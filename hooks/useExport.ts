'use client';

import { useState, useRef } from 'react';
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';
import { useVideoStore } from '@/store/useVideoStore';

export function useExport() {
  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const ffmpegRef = useRef(new FFmpeg());
  const { project, assets } = useVideoStore();

  const loadFFmpeg = async () => {
    const baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd';
    const ffmpeg = ffmpegRef.current;
    
    ffmpeg.on('log', ({ message }) => {
      console.log('FFmpeg Log:', message);
    });
    
    ffmpeg.on('progress', ({ time }) => {
      const actualDuration = project.clips.length > 0 
        ? Math.max(...project.clips.map(c => c.startTime + c.duration))
        : project.duration;
      if (actualDuration > 0) {
        const p = Math.round((time / (actualDuration * 1000000)) * 100);
        setProgress(Math.min(100, p));
      }
    });

    await ffmpeg.load({
      coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
      wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
    });
  };

  const exportVideo = async () => {
    setIsExporting(true);
    setProgress(0);
    setError(null);

    try {
      const ffmpeg = ffmpegRef.current;
      if (!ffmpeg.loaded) {
        await loadFFmpeg();
      }

      // 2. Write unique assets to FFmpeg FS
      const uniqueAssetIds = [...new Set(project.clips.map(c => c.assetId))];
      const usedAssets = uniqueAssetIds.map(id => assets.find(a => a.id === id)).filter(Boolean) as typeof assets;
      
      const assetFileMap = new Map<string, string>();
      for (let i = 0; i < usedAssets.length; i++) {
        const asset = usedAssets[i];
        const extension = asset.name.split('.').pop() || (asset.type === 'image' ? 'jpg' : 'mp4');
        const filename = `asset_${asset.id}.${extension}`;
        
        try {
          const data = asset.file ? await fetchFile(asset.file) : await fetchFile(asset.url);
          await ffmpeg.writeFile(filename, data);
          assetFileMap.set(asset.id, filename);
        } catch (err) {
          console.warn(`Failed to write asset ${asset.name} to FFmpeg FS:`, err);
        }
      }

      // 3. Build inputs and filter complex
      const actualDuration = project.clips.length > 0 
        ? Math.max(...project.clips.map(c => c.startTime + c.duration))
        : project.duration;

      const roundToEven = (num: number) => {
        const rounded = Math.round(num);
        const even = rounded % 2 === 0 ? rounded : rounded + 1;
        return Math.max(2, even);
      };

      const inputs: string[] = [
        '-f', 'lavfi', 
        '-t', actualDuration.toString(),
        '-i', `color=c=black:s=${project.width}x${project.height}:r=${project.fps}`
      ];

      const assetToInputIdx = new Map<string, number>();
      usedAssets.forEach((asset, idx) => {
        const filename = assetFileMap.get(asset.id);
        if (filename) {
          if (asset.type === 'image') {
            inputs.push('-loop', '1', '-i', filename);
          } else {
            inputs.push('-i', filename);
          }
          assetToInputIdx.set(asset.id, idx + 1); // +1 because index 0 is the background
        }
      });

      const videoClips = project.clips
        .filter(c => c.type === 'video' || c.type === 'image')
        .sort((a, b) => a.startTime - b.startTime);

      const audioClips = project.clips
        .filter(c => c.type === 'video' || c.type === 'audio')
        .sort((a, b) => a.startTime - b.startTime);

      let filterComplex = '';
      let lastVideoResult = '[0:v]';
      let lastAudioResult = '';

      if (videoClips.length === 0) {
        const result = await ffmpeg.exec([
          '-y',
          ...inputs,
          '-c:v', 'libx264',
          '-pix_fmt', 'yuv420p',
          '-preset', 'ultrafast',
          'output.mp4'
        ]);
        if (result !== 0) throw new Error(`FFmpeg failed with code ${result}`);
      } else {
        // Video processing
        videoClips.forEach((clip, index) => {
          const inputIdx = assetToInputIdx.get(clip.assetId);
          if (inputIdx === undefined) return;

          const clipId = `v${index}`;
          const w = roundToEven(clip.width * clip.scale);
          const h = roundToEven(clip.height * clip.scale);
          const asset = assets.find(a => a.id === clip.assetId);
          
          if (asset?.type === 'image') {
            filterComplex += `[${inputIdx}:v]scale=${w}:${h},setpts=PTS-STARTPTS+${clip.startTime}/TB[${clipId}_raw];`;
          } else {
            filterComplex += `[${inputIdx}:v]fps=${project.fps},trim=start=${clip.offset}:end=${clip.offset + clip.duration},setpts=PTS-STARTPTS+${clip.startTime}/TB,scale=${w}:${h}[${clipId}_raw];`;
          }
          
          filterComplex += `${lastVideoResult}[${clipId}_raw]overlay=x=${clip.x}:y=${clip.y}:enable='between(t,${clip.startTime},${clip.startTime + clip.duration})'`;
          
          if (index < videoClips.length - 1) {
            filterComplex += `[ov${index}];`;
            lastVideoResult = `[ov${index}]`;
          } else {
            filterComplex += `[outv]`;
            lastVideoResult = '[outv]';
          }
        });

        // Audio processing
        const audioLabels: string[] = [];
        const validAudioClips = audioClips.filter(clip => {
          const asset = assets.find(a => a.id === clip.assetId);
          const track = project.tracks.find(t => t.id === clip.trackId);
          const effectiveVolume = (clip.muted || track?.muted) ? 0 : clip.volume * (track?.volume ?? 1);
          return (asset?.type === 'video' || asset?.type === 'audio') && effectiveVolume > 0;
        });

        if (validAudioClips.length > 0) {
          filterComplex += ';';
          validAudioClips.forEach((clip, index) => {
            const inputIdx = assetToInputIdx.get(clip.assetId);
            if (inputIdx === undefined) return;

            const track = project.tracks.find(t => t.id === clip.trackId);
            const effectiveVolume = (clip.muted || track?.muted) ? 0 : clip.volume * (track?.volume ?? 1);
            const audioLabel = `a${index}`;
            const delayMs = Math.round(clip.startTime * 1000);
            
            let audioFilters = `atrim=start=${clip.offset}:end=${clip.offset + clip.duration},asetpts=PTS-STARTPTS,aresample=44100,volume=${effectiveVolume.toFixed(3)}`;
            
            if (clip.fadeInDuration && clip.fadeInDuration > 0) {
              audioFilters += `,afade=t=in:st=0:d=${clip.fadeInDuration}`;
            }
            
            if (clip.fadeOutDuration && clip.fadeOutDuration > 0) {
              const fadeOutStart = Math.max(0, clip.duration - clip.fadeOutDuration);
              audioFilters += `,afade=t=out:st=${fadeOutStart}:d=${clip.fadeOutDuration}`;
            }
            
            filterComplex += `[${inputIdx}:a]${audioFilters},adelay=${delayMs}|${delayMs}[${audioLabel}];`;
            audioLabels.push(`[${audioLabel}]`);
          });

          if (audioLabels.length > 0) {
            filterComplex += `${audioLabels.join('')}amix=inputs=${audioLabels.length}[outa]`;
            lastAudioResult = '[outa]';
          }
          
          // Remove potential trailing semicolon if amix wasn't added correctly
          if (filterComplex.endsWith(';')) {
            filterComplex = filterComplex.slice(0, -1);
          }
        }

        const ffmpegArgs = [
          '-y',
          ...inputs,
          '-filter_complex', filterComplex,
          '-map', '[outv]',
          '-t', actualDuration.toString(),
          '-c:v', 'libx264',
          '-pix_fmt', 'yuv420p',
          '-preset', 'ultrafast'
        ];

        if (lastAudioResult) {
          ffmpegArgs.push('-map', lastAudioResult, '-c:a', 'aac');
        }

        ffmpegArgs.push('output.mp4');

        const result = await ffmpeg.exec(ffmpegArgs);

        if (result !== 0) throw new Error(`FFmpeg failed with code ${result}`);
      }

      const data = await ffmpeg.readFile('output.mp4');
      const blob = new Blob([data as any], { type: 'video/mp4' });
      const url = URL.createObjectURL(blob);
      
      const a = document.createElement('a');
      a.href = url;
      a.download = `${project.name || 'video'}.mp4`;
      a.click();
    } catch (err: any) {
      console.error('Export Error:', err);
      setError(err.message || 'Erro durante a exportação');
    } finally {
      setIsExporting(false);
    }
  };

  return { exportVideo, isExporting, progress, error };
}
