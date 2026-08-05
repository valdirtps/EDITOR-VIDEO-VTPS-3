'use client';

import React, { useEffect, useRef, useState } from 'react';
import { 
  Play, 
  Pause, 
  Square, 
  ChevronLeft, 
  ChevronRight, 
  Maximize,
  ZoomIn,
  ZoomOut
} from 'lucide-react';
import { Stage, Layer, Rect, Image as KonvaImage, Text as KonvaText } from 'react-konva';
import { useVideoStore } from '@/store/useVideoStore';

export function PreviewPanel() {
  const { project, currentTime, isPlaying, setCurrentTime, setIsPlaying } = useVideoStore();
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const [scale, setScale] = useState(1);

  // Update dimensions on resize
  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current) {
        const { clientWidth, clientHeight } = containerRef.current;
        const padding = 40;
        const availableW = clientWidth - padding;
        const availableH = clientHeight - padding;
        
        const projectRatio = project.width / project.height;
        let w, h;
        
        if (availableW / availableH > projectRatio) {
          h = availableH;
          w = h * projectRatio;
        } else {
          w = availableW;
          h = w / projectRatio;
        }
        
        setDimensions({ width: w, height: h });
        setScale(w / project.width);
      }
    };
    
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, [project.width, project.height]);

  // Handle Playback
  useEffect(() => {
    let requestRef: number;
    let lastTime = Date.now();

    const animate = () => {
      if (isPlaying) {
        const now = Date.now();
        const deltaTime = (now - lastTime) / 1000;
        lastTime = now;
        
        setCurrentTime((prev) => {
          const nextTime = prev + deltaTime;
          if (nextTime >= project.duration) {
            setIsPlaying(false);
            return project.duration;
          }
          return nextTime;
        });
        
        requestRef = requestAnimationFrame(animate);
      }
    };

    if (isPlaying) {
      lastTime = Date.now();
      requestRef = requestAnimationFrame(animate);
    }

    return () => cancelAnimationFrame(requestRef);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying, project.duration]);

  const activeClips = project.clips
    .filter(clip => currentTime >= clip.startTime && currentTime <= clip.startTime + clip.duration)
    .sort((a, b) => a.zIndex - b.zIndex);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 100);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
  };

  return (
    <div className="flex flex-col h-full w-full" ref={containerRef}>
      <div className="flex-1 flex items-center justify-center p-8">
        <div 
          className="bg-black shadow-2xl overflow-hidden relative border border-zinc-800"
          style={{ width: dimensions.width, height: dimensions.height }}
        >
          <Stage width={dimensions.width} height={dimensions.height} scaleX={scale} scaleY={scale}>
            <Layer>
              <Rect width={project.width} height={project.height} fill="#000" />
              {activeClips.map((clip) => (
                <KonvaClip key={clip.id} clip={clip} currentTime={currentTime} />
              ))}
              <KonvaText 
                text={formatTime(currentTime)} 
                x={project.width - 250} 
                y={project.height - 80} 
                fontSize={60} 
                fill="rgba(255,255,255,0.3)" 
                fontFamily="monospace"
              />
            </Layer>
          </Stage>
        </div>
      </div>
      
      <div className="h-16 bg-zinc-900/50 border-t border-zinc-800 flex items-center justify-between px-6">
        <div className="text-zinc-400 font-mono text-sm w-32">
          {formatTime(currentTime)}
        </div>
        
        <div className="flex items-center gap-4">
          <button className="p-2 hover:bg-zinc-800 rounded-full text-zinc-400 transition-colors">
            <ChevronLeft size={20} />
          </button>
          
          <button 
            onClick={() => setIsPlaying(!isPlaying)}
            className="w-10 h-10 flex items-center justify-center bg-white text-black rounded-full hover:bg-zinc-200 transition-colors"
          >
            {isPlaying ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" className="ml-1" />}
          </button>
          
          <button className="p-2 hover:bg-zinc-800 rounded-full text-zinc-400 transition-colors">
            <ChevronRight size={20} />
          </button>
        </div>
        
        <div className="flex items-center gap-4 w-32 justify-end">
          <button className="p-1.5 hover:bg-zinc-800 rounded text-zinc-400">
            <Maximize size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}

function KonvaClip({ clip, currentTime }: { clip: any; currentTime: number }) {
  const { assets, isPlaying } = useVideoStore();
  const asset = assets.find(a => a.id === clip.assetId);
  const [mediaElement, setMediaElement] = useState<HTMLImageElement | HTMLVideoElement | null>(null);
  const mediaRef = useRef<HTMLVideoElement | HTMLAudioElement | null>(null);
  const imageRef = useRef<any>(null);

  useEffect(() => {
    if (!asset) return;
    
    if (asset.type === 'image') {
      const img = new window.Image();
      img.src = asset.url;
      img.onload = () => setMediaElement(img);
    } else if (asset.type === 'video' || asset.type === 'audio') {
      const el = document.createElement(asset.type);
      el.crossOrigin = 'anonymous';
      el.src = asset.url;
      el.muted = clip.muted;
      el.volume = Math.max(0, Math.min(1, clip.volume));
      if (el instanceof HTMLVideoElement) {
        el.playsInline = true;
      }
      
      const handleLoaded = () => {
        if (asset.type === 'video') {
          setMediaElement(el as HTMLVideoElement);
        }
        mediaRef.current = el as any;
        
        // Initial sync
        const mediaTime = (currentTime - clip.startTime) * clip.speed + clip.offset;
        el.currentTime = mediaTime;
      };

      el.addEventListener('canplay', handleLoaded, { once: true });
      el.load();

      return () => {
        el.removeEventListener('canplay', handleLoaded);
        el.pause();
        el.src = '';
        el.load();
      };
    }
  }, [asset?.id, clip.muted, clip.volume]);

  // Sync media time and force redraw
  useEffect(() => {
    if (mediaRef.current) {
      const isWithinRange = currentTime >= clip.startTime && currentTime <= clip.startTime + clip.duration;
      const mediaTime = (currentTime - clip.startTime) * clip.speed + clip.offset;

      if (isWithinRange) {
        // Calculate fade volume
        let fadeFactor = 1;
        const relativeTime = currentTime - clip.startTime;
        
        if (clip.fadeInDuration && relativeTime < clip.fadeInDuration) {
          fadeFactor = relativeTime / clip.fadeInDuration;
        } else if (clip.fadeOutDuration && (clip.duration - relativeTime) < clip.fadeOutDuration) {
          fadeFactor = Math.max(0, (clip.duration - relativeTime) / clip.fadeOutDuration);
        }

        // Only update properties if they changed
        if (mediaRef.current.muted !== clip.muted) mediaRef.current.muted = clip.muted;
        const clampedVolume = Math.max(0, Math.min(1, clip.volume * fadeFactor));
        if (mediaRef.current.volume !== clampedVolume) mediaRef.current.volume = clampedVolume;
        if (mediaRef.current.playbackRate !== clip.speed) mediaRef.current.playbackRate = clip.speed;

        if (isPlaying) {
          // During playback, only sync if drift is > 0.2s to prevent audio stutter
          if (Math.abs(mediaRef.current.currentTime - mediaTime) > 0.2) {
            mediaRef.current.currentTime = mediaTime;
          }
          
          if (mediaRef.current.paused) {
            mediaRef.current.play().catch(() => {});
          }
        } else {
          // Scrubbing/Paused: precise sync
          if (Math.abs(mediaRef.current.currentTime - mediaTime) > 0.03) {
            mediaRef.current.currentTime = mediaTime;
          }
          if (!mediaRef.current.paused) {
            mediaRef.current.pause();
          }
        }
      } else {
        if (!mediaRef.current.paused) {
          mediaRef.current.pause();
        }
      }
      
      // Force redraw if it's a video
      if (mediaRef.current instanceof HTMLVideoElement && imageRef.current) {
        imageRef.current.getLayer()?.batchDraw();
      }
    }
  }, [currentTime, isPlaying, clip.startTime, clip.duration, clip.offset, clip.speed, clip.muted, clip.volume]);

  if (clip.type === 'text') {
    return (
      <KonvaText 
        text={clip.text}
        x={clip.x}
        y={clip.y}
        fontSize={clip.fontSize}
        fill={clip.color}
        opacity={clip.opacity}
        rotation={clip.rotation}
        draggable
      />
    );
  }

  // Audio is invisible
  if (clip.type === 'audio') {
    return null;
  }

  if (!mediaElement) {
    return (
      <Rect 
        x={clip.x}
        y={clip.y}
        width={clip.width || 640}
        height={clip.height || 360}
        fill="#27272a"
        stroke="#3f3f46"
        strokeWidth={4}
        cornerRadius={8}
      />
    );
  }

  return (
    <KonvaImage 
      ref={imageRef}
      image={mediaElement}
      x={clip.x}
      y={clip.y}
      width={clip.width}
      height={clip.height}
      scaleX={clip.scale}
      scaleY={clip.scale}
      rotation={clip.rotation}
      opacity={clip.opacity}
      draggable
    />
  );
}
