'use client';

import { useState, useRef } from 'react';
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';
import { useVideoStore } from '@/store/useVideoStore';
import { TransitionType, VideoClip } from '@/types/video';

const MASK_W = 240;
const MASK_H = 136; // even dimensions
const MASK_FPS = 15;

const MATTE_TRANSITIONS = new Set<TransitionType>(['funnel', 'puzzle', 'star', 'zoom']);
const WIPE_TRANSITIONS = new Set<TransitionType>(['wipe-left', 'wipe-right', 'wipe-up', 'wipe-down']);

function roundToEven(num: number): number {
  const rounded = Math.round(num);
  const even = rounded % 2 === 0 ? rounded : rounded + 1;
  return Math.max(2, even);
}

async function canvasToUint8Array(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => {
      if (b) resolve(b);
      else reject(new Error('Falha ao gerar frame PNG para exportação'));
    }, 'image/png');
  });
  const buf = await blob.arrayBuffer();
  return new Uint8Array(buf);
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function wrapCanvasLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    if (para === '') {
      lines.push('');
      continue;
    }
    const words = para.split(' ');
    let currentLine = '';

    for (const word of words) {
      const testLine = currentLine ? `${currentLine} ${word}` : word;
      if (ctx.measureText(testLine).width <= maxWidth || !currentLine) {
        currentLine = testLine;
      } else {
        lines.push(currentLine);
        currentLine = word;
      }
    }
    if (currentLine) {
      lines.push(currentLine);
    }
  }

  return lines.length > 0 ? lines : [''];
}

async function renderTextClipToPng(clip: VideoClip): Promise<{
  bytes: Uint8Array;
  width: number;
  height: number;
}> {
  const fontFamily = clip.fontFamily || 'Plus Jakarta Sans';
  const fontSize = Math.max(10, clip.fontSize || 48);
  const isBold = clip.fontWeight === 'bold';
  const isItalic = clip.fontStyle === 'italic';
  const fontSpec = `${isItalic ? 'italic ' : ''}${isBold ? 'bold ' : ''}${fontSize}px "${fontFamily}", sans-serif`;

  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
      await document.fonts.load(`${isItalic ? 'italic ' : ''}${isBold ? '700 ' : '400 '}${fontSize}px "${fontFamily}"`);
    } catch {
      // Fallback safely if font check errors
    }
  }

  const rawText = clip.text || 'Texto';
  const displayText = clip.textTransform === 'uppercase' ? rawText.toUpperCase() : rawText;
  const padding = clip.backgroundColor ? 16 : 0;
  const strokeWidth = Math.max(0, clip.strokeWidth ?? 0);
  const boxWidth = roundToEven(Math.max(120, clip.width || 640));
  const baseBoxHeight = roundToEven(Math.max(48, clip.height || 120));

  const measureCanvas = document.createElement('canvas');
  const mctx = measureCanvas.getContext('2d')!;
  mctx.font = fontSpec;
  if ('letterSpacing' in mctx) {
    (mctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${clip.letterSpacing ?? 0}px`;
  }

  const innerWidth = Math.max(40, boxWidth - padding * 2);
  const lines = wrapCanvasLines(mctx, displayText, innerWidth);
  const lineHeight = Math.round(fontSize * 1.2);
  const contentHeight = lines.length * lineHeight + padding * 2 + strokeWidth * 2 + 20;
  const boxHeight = roundToEven(Math.max(baseBoxHeight, contentHeight));

  const canvas = document.createElement('canvas');
  canvas.width = boxWidth;
  canvas.height = boxHeight;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, boxWidth, boxHeight);

  if (clip.backgroundColor) {
    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = clip.backgroundColor;
    drawRoundedRectPath(ctx, 0, 0, boxWidth, baseBoxHeight, 14);
    ctx.fill();
    ctx.restore();
  }

  ctx.font = fontSpec;
  if ('letterSpacing' in ctx) {
    (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${clip.letterSpacing ?? 0}px`;
  }

  const align = clip.textAlign || 'center';
  ctx.textAlign = align;
  ctx.textBaseline = 'top';

  const anchorX =
    align === 'left'
      ? padding
      : align === 'right'
        ? boxWidth - padding
        : boxWidth / 2;

  const hasShadow = Boolean(clip.textShadow);
  const strokePadding = Math.ceil(strokeWidth / 2);

  lines.forEach((line, idx) => {
    const lineY = padding + strokePadding + idx * lineHeight;

    ctx.save();
    if (hasShadow) {
      ctx.shadowColor = clip.textShadowColor || 'rgba(0,0,0,0.85)';
      ctx.shadowBlur = 12;
      ctx.shadowOffsetX = 3;
      ctx.shadowOffsetY = 4;
    }

    if (strokeWidth > 0) {
      ctx.strokeStyle = clip.strokeColor || '#000000';
      ctx.lineWidth = strokeWidth;
      ctx.lineJoin = 'round';
      ctx.miterLimit = 2;
      ctx.strokeText(line, anchorX, lineY);
    }

    if (strokeWidth > 0) {
      // Draw crisp fill above stroke without double-shadowing the interior
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
    }

    ctx.fillStyle = clip.color || '#ffffff';
    ctx.fillText(line, anchorX, lineY);
    ctx.restore();

    if (clip.textDecoration === 'underline' && line.length > 0) {
      const measuredW = ctx.measureText(line).width;
      const lineStartX =
        align === 'left'
          ? anchorX
          : align === 'right'
            ? anchorX - measuredW
            : anchorX - measuredW / 2;
      const underlineY = lineY + fontSize * 0.94;
      ctx.save();
      ctx.strokeStyle = clip.color || '#ffffff';
      ctx.lineWidth = Math.max(2, Math.round(fontSize * 0.06));
      ctx.beginPath();
      ctx.moveTo(lineStartX, underlineY);
      ctx.lineTo(lineStartX + measuredW, underlineY);
      ctx.stroke();
      ctx.restore();
    }
  });

  const bytes = await canvasToUint8Array(canvas);
  return { bytes, width: boxWidth, height: boxHeight };
}

async function generateMatteFrames(
  type: TransitionType,
  duration: number,
  direction: 'in' | 'out'
): Promise<Uint8Array[]> {
  const frameCount = Math.max(2, Math.ceil(duration * MASK_FPS));
  const totalFrames = direction === 'out' ? frameCount + 2 : frameCount;
  const canvas = document.createElement('canvas');
  canvas.width = MASK_W;
  canvas.height = MASK_H;
  const ctx = canvas.getContext('2d')!;
  const frames: Uint8Array[] = [];

  for (let i = 0; i < totalFrames; i++) {
    const rawProgress = i >= frameCount ? 1 : i / Math.max(1, frameCount - 1);
    const progress = direction === 'in' ? rawProgress : Math.max(0, 1 - rawProgress);

    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, MASK_W, MASK_H);

    if (progress > 0) {
      ctx.fillStyle = '#ffffff';
      if (type === 'funnel') {
        const radius = (Math.max(MASK_W, MASK_H) / 1.5) * progress;
        ctx.beginPath();
        ctx.arc(MASK_W / 2, MASK_H / 2, Math.max(0, radius), 0, Math.PI * 2);
        ctx.fill();
      } else if (type === 'puzzle') {
        const cols = 5;
        const rows = 3;
        const blockW = MASK_W / cols;
        const blockH = MASK_H / rows;
        const count = Math.ceil(progress * cols * rows);
        for (let b = 0; b < count; b++) {
          const r = Math.floor(b / cols);
          const c = b % cols;
          ctx.fillRect(c * blockW, r * blockH, blockW + 0.5, blockH + 0.5);
        }
      } else if (type === 'star') {
        const cx = MASK_W / 2;
        const cy = MASK_H / 2;
        const spikes = 5;
        const outerRadius = (Math.max(MASK_W, MASK_H) / 1.5) * progress;
        const innerRadius = outerRadius / 2.5;
        let rot = (Math.PI / 2) * 3;
        const step = Math.PI / spikes;
        ctx.beginPath();
        ctx.moveTo(cx, cy - outerRadius);
        for (let s = 0; s < spikes; s++) {
          ctx.lineTo(cx + Math.cos(rot) * outerRadius, cy + Math.sin(rot) * outerRadius);
          rot += step;
          ctx.lineTo(cx + Math.cos(rot) * innerRadius, cy + Math.sin(rot) * innerRadius);
          rot += step;
        }
        ctx.lineTo(cx, cy - outerRadius);
        ctx.closePath();
        ctx.fill();
      } else if (type === 'zoom') {
        const rw = MASK_W * progress;
        const rh = MASK_H * progress;
        ctx.fillRect((MASK_W - rw) / 2, (MASK_H - rh) / 2, rw, rh);
      }
    }

    frames.push(await canvasToUint8Array(canvas));
  }

  return frames;
}

export function useExport() {
  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const ffmpegRef = useRef<FFmpeg | null>(null);
  const exportDurationRef = useRef(1);
  const probeLogBufferRef = useRef<string[]>([]);
  const isProbingRef = useRef(false);

  const getFFmpeg = () => {
    if (!ffmpegRef.current) {
      ffmpegRef.current = new FFmpeg();
    }
    return ffmpegRef.current;
  };

  const loadFFmpeg = async () => {
    const baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd';
    const ffmpeg = getFFmpeg();

    ffmpeg.on('log', ({ message }) => {
      if (isProbingRef.current) {
        probeLogBufferRef.current.push(message);
      }
      console.log('FFmpeg Log:', message);
    });

    ffmpeg.on('progress', ({ time }) => {
      const total = exportDurationRef.current;
      if (total > 0 && time >= 0) {
        const p = Math.round((time / (total * 1000000)) * 100);
        setProgress(Math.max(0, Math.min(99, p)));
      }
    });

    await ffmpeg.load({
      coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
      wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
    });
  };

  const exportVideo = async () => {
    const { project, assets, loadCustomTextLibrary } = useVideoStore.getState();
    loadCustomTextLibrary();

    setIsExporting(true);
    setProgress(0);
    setError(null);

    const writtenFiles: string[] = [];

    try {
      const ffmpeg = getFFmpeg();
      if (!ffmpeg.loaded) {
        await loadFFmpeg();
      }

      const actualDuration =
        project.clips.length > 0
          ? Math.max(0.5, ...project.clips.map((c) => c.startTime + c.duration))
          : Math.max(1, project.duration);
      exportDurationRef.current = actualDuration;

      const trackMap = new Map(project.tracks.map((t) => [t.id, t]));

      // 1. Write unique media assets (video/image/audio) to FFmpeg FS
      const uniqueAssetIds = [
        ...new Set(
          project.clips
            .filter((c) => c.type !== 'text')
            .map((c) => c.assetId)
        ),
      ];
      const usedAssets = uniqueAssetIds
        .map((id) => assets.find((a) => a.id === id))
        .filter(Boolean) as typeof assets;

      const assetFileMap = new Map<string, string>();
      const videoHasAudioMap = new Map<string, boolean>();

      for (const asset of usedAssets) {
        const extension = asset.name.split('.').pop() || (asset.type === 'image' ? 'jpg' : 'mp4');
        const filename = `asset_${asset.id}.${extension}`;

        try {
          const data = asset.file ? await fetchFile(asset.file) : await fetchFile(asset.url);
          await ffmpeg.writeFile(filename, data);
          writtenFiles.push(filename);
          assetFileMap.set(asset.id, filename);

          if (asset.type === 'video') {
            probeLogBufferRef.current = [];
            isProbingRef.current = true;
            try {
              await ffmpeg.exec(['-i', filename]);
            } catch {
              // -i without output always returns non-zero after printing stream metadata
            } finally {
              isProbingRef.current = false;
            }
            const hasAudio = probeLogBufferRef.current.some((line) =>
              /Stream\s+#0:\d+.*:\s*Audio:/i.test(line)
            );
            videoHasAudioMap.set(asset.id, hasAudio);
          }
        } catch (err) {
          console.warn(`Failed to write asset ${asset.name} to FFmpeg FS:`, err);
        }
      }

      // 2. Collect visible visual clips sorted bottom-to-top just like PreviewPanel
      const visualClips = project.clips
        .filter((clip) => {
          if (clip.type !== 'video' && clip.type !== 'image' && clip.type !== 'text') return false;
          const track = trackMap.get(clip.trackId);
          return track ? track.visible !== false : true;
        })
        .sort((a, b) => {
          const orderA = trackMap.get(a.trackId)?.order ?? 0;
          const orderB = trackMap.get(b.trackId)?.order ?? 0;
          if (orderA !== orderB) return orderB - orderA;
          if (a.zIndex !== b.zIndex) return a.zIndex - b.zIndex;
          return a.startTime - b.startTime;
        });

      const audioClips = project.clips
        .filter((c) => c.type === 'video' || c.type === 'audio')
        .sort((a, b) => a.startTime - b.startTime);

      const inputs: string[] = [
        '-f', 'lavfi',
        '-t', actualDuration.toFixed(3),
        '-i', `color=c=black:s=${roundToEven(project.width)}x${roundToEven(project.height)}:r=${project.fps}`,
      ];

      let nextInputIdx = 1;
      const assetToInputIdx = new Map<string, number>();
      for (const asset of usedAssets) {
        const filename = assetFileMap.get(asset.id);
        if (!filename) continue;
        if (asset.type === 'image') {
          inputs.push('-loop', '1', '-i', filename);
        } else {
          inputs.push('-i', filename);
        }
        assetToInputIdx.set(asset.id, nextInputIdx++);
      }

      // 3. Render Text clips to transparent PNGs and add them as looped inputs
      const textInputMap = new Map<string, { inputIdx: number; width: number; height: number }>();
      for (let i = 0; i < visualClips.length; i++) {
        const clip = visualClips[i];
        if (clip.type !== 'text') continue;
        const rendered = await renderTextClipToPng(clip);
        const textFilename = `text_${i}_${clip.id}.png`;
        await ffmpeg.writeFile(textFilename, rendered.bytes);
        writtenFiles.push(textFilename);
        inputs.push('-loop', '1', '-i', textFilename);
        textInputMap.set(clip.id, {
          inputIdx: nextInputIdx++,
          width: rendered.width,
          height: rendered.height,
        });
      }

      // 4. Pre-generate matte PNG sequences for funnel / puzzle / star / zoom transitions
      const matteInputsMap = new Map<
        string,
        {
          inIdx?: number;
          outIdx?: number;
          dIn: number;
          dOut: number;
        }
      >();

      for (let i = 0; i < visualClips.length; i++) {
        const clip = visualClips[i];
        let dIn =
          clip.transitionIn && clip.transitionIn.type !== 'none'
            ? Math.max(0.05, clip.transitionIn.duration)
            : 0;
        let dOut =
          clip.transitionOut && clip.transitionOut.type !== 'none'
            ? Math.max(0.05, clip.transitionOut.duration)
            : 0;
        if (dIn + dOut > clip.duration - 0.04) {
          const ratio = Math.max(0.02, (clip.duration - 0.04) / (dIn + dOut));
          dIn *= ratio;
          dOut *= ratio;
        }

        const entry: { inIdx?: number; outIdx?: number; dIn: number; dOut: number } = { dIn, dOut };

        if (dIn > 0 && clip.transitionIn && MATTE_TRANSITIONS.has(clip.transitionIn.type)) {
          const frames = await generateMatteFrames(clip.transitionIn.type, dIn, 'in');
          for (let f = 0; f < frames.length; f++) {
            const fname = `mask_${i}_in_${String(f).padStart(4, '0')}.png`;
            await ffmpeg.writeFile(fname, frames[f]);
            writtenFiles.push(fname);
          }
          inputs.push('-framerate', String(MASK_FPS), '-start_number', '0', '-i', `mask_${i}_in_%04d.png`);
          entry.inIdx = nextInputIdx++;
        }

        if (dOut > 0 && clip.transitionOut && MATTE_TRANSITIONS.has(clip.transitionOut.type)) {
          const frames = await generateMatteFrames(clip.transitionOut.type, dOut, 'out');
          for (let f = 0; f < frames.length; f++) {
            const fname = `mask_${i}_out_${String(f).padStart(4, '0')}.png`;
            await ffmpeg.writeFile(fname, frames[f]);
            writtenFiles.push(fname);
          }
          const outOffset = Math.max(0, clip.duration - dOut);
          inputs.push(
            '-framerate', String(MASK_FPS),
            '-start_number', '0',
            '-itsoffset', outOffset.toFixed(3),
            '-i', `mask_${i}_out_%04d.png`
          );
          entry.outIdx = nextInputIdx++;
        }

        matteInputsMap.set(clip.id, entry);
      }

      // 5. Build Filter Complex
      const filterParts: string[] = [];
      let lastVideoResult = '[0:v]';

      visualClips.forEach((clip, index) => {
        const isText = clip.type === 'text';
        const textMeta = isText ? textInputMap.get(clip.id) : undefined;
        const mediaInputIdx = isText ? textMeta?.inputIdx : assetToInputIdx.get(clip.assetId);
        if (mediaInputIdx === undefined) return;

        const asset = isText ? undefined : assets.find((a) => a.id === clip.assetId);
        const rawW = isText ? (textMeta?.width || clip.width) : clip.width;
        const rawH = isText ? (textMeta?.height || clip.height) : clip.height;
        const w = roundToEven(rawW * clip.scale);
        const h = roundToEven(rawH * clip.scale);

        const clipId = `v${index}`;
        const clipChain: string[] = [];

        if (isText || asset?.type === 'image') {
          clipChain.push(
            `fps=${project.fps}`,
            `trim=start=0:duration=${clip.duration.toFixed(3)}`,
            'setpts=PTS-STARTPTS',
            `scale=${w}:${h}`
          );
        } else {
          const safeSpeed = Math.max(0.25, clip.speed || 1);
          const trimEnd = clip.offset + clip.duration * safeSpeed;
          clipChain.push(
            `fps=${project.fps}`,
            `trim=start=${clip.offset.toFixed(3)}:end=${trimEnd.toFixed(3)}`,
            `setpts=(PTS-STARTPTS)/${safeSpeed.toFixed(4)}`,
            `scale=${w}:${h}`
          );
        }

        if (
          !isText &&
          (Math.abs(clip.brightness - 1) > 0.01 ||
            Math.abs(clip.contrast - 1) > 0.01 ||
            Math.abs(clip.saturation - 1) > 0.01)
        ) {
          const eqBright = Math.max(-1, Math.min(1, clip.brightness - 1)).toFixed(3);
          const eqContrast = Math.max(0, Math.min(10, clip.contrast)).toFixed(3);
          const eqSat = Math.max(0, Math.min(3, clip.saturation)).toFixed(3);
          clipChain.push(`eq=brightness=${eqBright}:contrast=${eqContrast}:saturation=${eqSat}`);
        }

        clipChain.push('format=rgba');

        const matteInfo = matteInputsMap.get(clip.id);
        const dIn = matteInfo?.dIn ?? 0;
        const dOut = matteInfo?.dOut ?? 0;
        const hasMatteIn = matteInfo?.inIdx !== undefined;
        const hasMatteOut = matteInfo?.outIdx !== undefined;

        let currentLabel = `${clipId}_pre`;
        filterParts.push(`[${mediaInputIdx}:v]${clipChain.join(',')}[${currentLabel}]`);

        // Apply alpha matte for funnel / puzzle / star / zoom if needed
        if (hasMatteIn || hasMatteOut) {
          let maskLabel = `${clipId}_mbase`;
          filterParts.push(
            `color=c=white:s=${MASK_W}x${MASK_H}:r=${project.fps}:d=${clip.duration.toFixed(3)}[${maskLabel}]`
          );

          if (hasMatteIn && matteInfo?.inIdx !== undefined) {
            const nextMask = `${clipId}_m_in`;
            filterParts.push(
              `[${maskLabel}][${matteInfo.inIdx}:v]overlay=0:0:eof_action=pass:enable='lt(t,${dIn.toFixed(3)})'[${nextMask}]`
            );
            maskLabel = nextMask;
          }

          if (hasMatteOut && matteInfo?.outIdx !== undefined) {
            const nextMask = `${clipId}_m_out`;
            const outStart = Math.max(0, clip.duration - dOut);
            filterParts.push(
              `[${maskLabel}][${matteInfo.outIdx}:v]overlay=0:0:eof_action=repeat:enable='gte(t,${outStart.toFixed(3)})'[${nextMask}]`
            );
            maskLabel = nextMask;
          }

          const scaledMaskLabel = `${clipId}_mask`;
          filterParts.push(
            `[${maskLabel}]scale=${w}:${h}:flags=bilinear,format=gray[${scaledMaskLabel}]`
          );

          const mergedLabel = `${clipId}_masked`;
          filterParts.push(`[${currentLabel}][${scaledMaskLabel}]alphamerge[${mergedLabel}]`);
          currentLabel = mergedLabel;
        }

        // Post-matte opacity, rotation, fade transitions, and timeline offset
        const postFilters: string[] = [];

        if (clip.opacity < 0.999) {
          postFilters.push(`colorchannelmixer=aa=${Math.max(0, Math.min(1, clip.opacity)).toFixed(3)}`);
        }

        if (dIn > 0 && clip.transitionIn) {
          const tIn = clip.transitionIn.type;
          if (tIn === 'crossfade' || tIn === 'zoom' || (isText && (tIn === 'fade-to-black' || tIn === 'fade-to-white'))) {
            postFilters.push(`fade=t=in:st=0:d=${dIn.toFixed(3)}:alpha=1`);
          } else if (tIn === 'fade-to-black') {
            postFilters.push(`fade=t=in:st=0:d=${dIn.toFixed(3)}:color=black`);
          } else if (tIn === 'fade-to-white') {
            postFilters.push(`fade=t=in:st=0:d=${dIn.toFixed(3)}:color=white`);
          }
        }

        if (dOut > 0 && clip.transitionOut) {
          const tOut = clip.transitionOut.type;
          const fadeOutStart = Math.max(0, clip.duration - dOut);
          if (tOut === 'crossfade' || tOut === 'zoom' || (isText && (tOut === 'fade-to-black' || tOut === 'fade-to-white'))) {
            postFilters.push(`fade=t=out:st=${fadeOutStart.toFixed(3)}:d=${dOut.toFixed(3)}:alpha=1`);
          } else if (tOut === 'fade-to-black') {
            postFilters.push(`fade=t=out:st=${fadeOutStart.toFixed(3)}:d=${dOut.toFixed(3)}:color=black`);
          } else if (tOut === 'fade-to-white') {
            postFilters.push(`fade=t=out:st=${fadeOutStart.toFixed(3)}:d=${dOut.toFixed(3)}:color=white`);
          }
        }

        if (clip.rotation && Math.abs(clip.rotation) > 0.05) {
          const rad = ((clip.rotation * Math.PI) / 180).toFixed(5);
          postFilters.push(`rotate=${rad}:fillcolor=black@0:ow=rotw(${rad}):oh=roth(${rad})`);
        }

        postFilters.push(`setpts=PTS-STARTPTS+${clip.startTime.toFixed(3)}/TB`);

        const readyLabel = `${clipId}_ready`;
        filterParts.push(`[${currentLabel}]${postFilters.join(',')}[${readyLabel}]`);

        // Wipe expressions for overlay x / y
        const S = clip.startTime;
        const E = clip.startTime + clip.duration;
        const baseX = Math.round(clip.x);
        const baseY = Math.round(clip.y);

        const inType = dIn > 0 ? clip.transitionIn?.type : undefined;
        const outType = dOut > 0 ? clip.transitionOut?.type : undefined;

        let xExpr = String(baseX);
        let yExpr = String(baseY);

        const inWipeX =
          inType === 'wipe-left'
            ? `${baseX}+(1-min(1,max(0,(t-${S.toFixed(3)})/${dIn.toFixed(3)})))*w`
            : inType === 'wipe-right'
              ? `${baseX}-(1-min(1,max(0,(t-${S.toFixed(3)})/${dIn.toFixed(3)})))*w`
              : null;

        const outWipeX =
          outType === 'wipe-left'
            ? `${baseX}-(1-min(1,max(0,(${E.toFixed(3)}-t)/${dOut.toFixed(3)})))*w`
            : outType === 'wipe-right'
              ? `${baseX}+(1-min(1,max(0,(${E.toFixed(3)}-t)/${dOut.toFixed(3)})))*w`
              : null;

        if (inWipeX && outWipeX) {
          xExpr = `if(lt(t,${(S + dIn).toFixed(3)}),${inWipeX},if(gt(t,${(E - dOut).toFixed(3)}),${outWipeX},${baseX}))`;
        } else if (inWipeX) {
          xExpr = `if(lt(t,${(S + dIn).toFixed(3)}),${inWipeX},${baseX})`;
        } else if (outWipeX) {
          xExpr = `if(gt(t,${(E - dOut).toFixed(3)}),${outWipeX},${baseX})`;
        }

        const inWipeY =
          inType === 'wipe-up'
            ? `${baseY}+(1-min(1,max(0,(t-${S.toFixed(3)})/${dIn.toFixed(3)})))*h`
            : inType === 'wipe-down'
              ? `${baseY}-(1-min(1,max(0,(t-${S.toFixed(3)})/${dIn.toFixed(3)})))*h`
              : null;

        const outWipeY =
          outType === 'wipe-up'
            ? `${baseY}-(1-min(1,max(0,(${E.toFixed(3)}-t)/${dOut.toFixed(3)})))*h`
            : outType === 'wipe-down'
              ? `${baseY}+(1-min(1,max(0,(${E.toFixed(3)}-t)/${dOut.toFixed(3)})))*h`
              : null;

        if (inWipeY && outWipeY) {
          yExpr = `if(lt(t,${(S + dIn).toFixed(3)}),${inWipeY},if(gt(t,${(E - dOut).toFixed(3)}),${outWipeY},${baseY}))`;
        } else if (inWipeY) {
          yExpr = `if(lt(t,${(S + dIn).toFixed(3)}),${inWipeY},${baseY})`;
        } else if (outWipeY) {
          yExpr = `if(gt(t,${(E - dOut).toFixed(3)}),${outWipeY},${baseY})`;
        }

        const hasWipe =
          (inType && WIPE_TRANSITIONS.has(inType)) ||
          (outType && WIPE_TRANSITIONS.has(outType));
        const outOvLabel = `ov_${index}`;

        const xParam = hasWipe && xExpr !== String(baseX) ? `'${xExpr}'` : xExpr;
        const yParam = hasWipe && yExpr !== String(baseY) ? `'${yExpr}'` : yExpr;

        filterParts.push(
          `${lastVideoResult}[${readyLabel}]overlay=x=${xParam}:y=${yParam}:enable='between(t,${S.toFixed(3)},${E.toFixed(3)})'[${outOvLabel}]`
        );
        lastVideoResult = `[${outOvLabel}]`;
      });

      if (lastVideoResult !== '[0:v]') {
        filterParts.push(`${lastVideoResult}format=yuv420p[outv]`);
        lastVideoResult = '[outv]';
      }

      // 6. Audio processing (only for assets that actually contain an audio stream)
      const audioLabels: string[] = [];
      const validAudioClips = audioClips.filter((clip) => {
        const asset = assets.find((a) => a.id === clip.assetId);
        if (!asset) return false;
        if (asset.type === 'video' && !videoHasAudioMap.get(asset.id)) return false;
        const track = trackMap.get(clip.trackId);
        const effectiveVolume = clip.muted || track?.muted ? 0 : clip.volume * (track?.volume ?? 1);
        return (asset.type === 'video' || asset.type === 'audio') && effectiveVolume > 0;
      });

      let lastAudioResult = '';
      validAudioClips.forEach((clip, index) => {
        const inputIdx = assetToInputIdx.get(clip.assetId);
        if (inputIdx === undefined) return;

        const track = trackMap.get(clip.trackId);
        const effectiveVolume = clip.muted || track?.muted ? 0 : clip.volume * (track?.volume ?? 1);
        const audioLabel = `a_${index}`;
        const delayMs = Math.round(clip.startTime * 1000);
        const safeSpeed = Math.max(0.25, clip.speed || 1);
        const atrimEnd = clip.offset + clip.duration * safeSpeed;

        let audioFilters = `atrim=start=${clip.offset.toFixed(3)}:end=${atrimEnd.toFixed(3)},asetpts=PTS-STARTPTS,aresample=44100,volume=${effectiveVolume.toFixed(3)}`;

        if (clip.fadeInDuration && clip.fadeInDuration > 0) {
          audioFilters += `,afade=t=in:st=0:d=${Math.min(clip.duration, clip.fadeInDuration).toFixed(3)}`;
        }

        if (clip.fadeOutDuration && clip.fadeOutDuration > 0) {
          const dFadeOut = Math.min(clip.duration, clip.fadeOutDuration);
          const fadeOutStart = Math.max(0, clip.duration - dFadeOut);
          audioFilters += `,afade=t=out:st=${fadeOutStart.toFixed(3)}:d=${dFadeOut.toFixed(3)}`;
        }

        filterParts.push(`[${inputIdx}:a]${audioFilters},adelay=${delayMs}|${delayMs}[${audioLabel}]`);
        audioLabels.push(`[${audioLabel}]`);
      });

      if (audioLabels.length > 0) {
        filterParts.push(`${audioLabels.join('')}amix=inputs=${audioLabels.length}:normalize=0[outa]`);
        lastAudioResult = '[outa]';
      }

      const ffmpegArgs: string[] = ['-y', ...inputs];

      if (filterParts.length > 0) {
        ffmpegArgs.push('-filter_complex', filterParts.join(';'));
      }

      ffmpegArgs.push(
        '-map', lastVideoResult,
        '-t', actualDuration.toFixed(3),
        '-c:v', 'libx264',
        '-pix_fmt', 'yuv420p',
        '-preset', 'ultrafast'
      );

      if (lastAudioResult) {
        ffmpegArgs.push('-map', lastAudioResult, '-c:a', 'aac');
      }

      ffmpegArgs.push('output.mp4');

      const result = await ffmpeg.exec(ffmpegArgs);
      if (result !== 0) throw new Error(`FFmpeg failed with code ${result}`);

      const data = await ffmpeg.readFile('output.mp4');
      writtenFiles.push('output.mp4');
      const blob = new Blob([data as BlobPart], { type: 'video/mp4' });
      const url = URL.createObjectURL(blob);

      const a = document.createElement('a');
      a.href = url;
      a.download = `${project.name || 'video'}.mp4`;
      a.click();
      setProgress(100);

      setTimeout(() => {
        try {
          URL.revokeObjectURL(url);
        } catch {
          // ignore revoke errors
        }
      }, 10000);
    } catch (err: unknown) {
      console.error('Export Error:', err);
      const message = err instanceof Error ? err.message : 'Erro durante a exportação';
      setError(message);
    } finally {
      const ffmpeg = ffmpegRef.current;
      if (ffmpeg?.loaded) {
        for (const f of writtenFiles) {
          try {
            await ffmpeg.deleteFile(f);
          } catch {
            // ignore cleanup errors
          }
        }
      }
      setIsExporting(false);
    }
  };

  return { exportVideo, isExporting, progress, error };
}
