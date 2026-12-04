'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { 
  Play, 
  Pause, 
  ChevronLeft, 
  ChevronRight, 
  SkipBack,
  SkipForward,
  Maximize,
  Repeat,
  Grid,
  Zap,
  Volume2,
  SlidersHorizontal
} from 'lucide-react';
import { Stage, Layer, Group, Rect, Image as KonvaImage, Text as KonvaText, Line } from 'react-konva';
import { useVideoStore } from '@/store/useVideoStore';
import { AspectRatioPreset, VideoClip } from '@/types/video';

export function PreviewPanel() {
  const { 
    project, 
    currentTime, 
    isPlaying, 
    setCurrentTime, 
    setIsPlaying,
    isLooping,
    toggleLooping,
    showGuides,
    toggleGuides,
    playbackSpeed,
    setPlaybackSpeed,
    setAspectRatio,
    performanceMode,
    loadCustomTextLibrary
  } = useVideoStore();

  const containerRef = useRef<HTMLDivElement>(null);
  const stageAreaRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const [scale, setScale] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    loadCustomTextLibrary();
  }, [loadCustomTextLibrary]);

  // Update canvas dimensions strictly based on middle viewport stage area
  useEffect(() => {
    const updateSize = () => {
      if (stageAreaRef.current) {
        const { clientWidth, clientHeight } = stageAreaRef.current;
        if (clientWidth === 0 || clientHeight === 0) return;

        const padding = 20;
        const availableW = Math.max(80, clientWidth - padding);
        const availableH = Math.max(60, clientHeight - padding);
        
        const projectRatio = project.width / project.height;
        let w: number;
        let h: number;
        
        if (availableW / availableH > projectRatio) {
          h = availableH;
          w = h * projectRatio;
        } else {
          w = availableW;
          h = w / projectRatio;
        }
        
        setDimensions({ width: Math.round(w), height: Math.round(h) });
        setScale(w / project.width);
      }
    };
    
    updateSize();

    let resizeObserver: ResizeObserver | null = null;
    if (stageAreaRef.current && typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        updateSize();
      });
      resizeObserver.observe(stageAreaRef.current);
    }

    window.addEventListener('resize', updateSize);
    return () => {
      if (resizeObserver) resizeObserver.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, [project.width, project.height]);

  const mediaEnd = project.clips.length > 0
    ? Math.max(...project.clips.map(c => c.startTime + c.duration))
    : 0;

  // Handle Playback Loop
  useEffect(() => {
    let requestRef: number;
    let lastTime = performance.now();

    const animate = (now: number) => {
      if (isPlaying) {
        const deltaTime = ((now - lastTime) / 1000) * playbackSpeed;
        lastTime = now;
        
        setCurrentTime((prev) => {
          if (mediaEnd <= 0) {
            setIsPlaying(false);
            return 0;
          }

          const nextTime = prev + deltaTime;
          if (nextTime >= mediaEnd) {
            if (isLooping) {
              return 0;
            } else {
              setIsPlaying(false);
              return mediaEnd;
            }
          }
          return nextTime;
        });
        
        requestRef = requestAnimationFrame(animate);
      }
    };

    if (isPlaying) {
      lastTime = performance.now();
      requestRef = requestAnimationFrame(animate);
    }

    return () => cancelAnimationFrame(requestRef);
  }, [isPlaying, mediaEnd, playbackSpeed, isLooping, setCurrentTime, setIsPlaying]);

  const trackMap = new Map(project.tracks.map(t => [t.id, t]));
  const visibleClips = project.clips
    .filter(clip => {
      const track = trackMap.get(clip.trackId);
      return track ? track.visible !== false : true;
    })
    .sort((a, b) => {
      const orderA = trackMap.get(a.trackId)?.order ?? 0;
      const orderB = trackMap.get(b.trackId)?.order ?? 0;
      if (orderA !== orderB) return orderB - orderA; // higher order (bottom track) drawn first
      return a.zIndex - b.zIndex;
    });

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 100);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
  };

  const stepFrame = (frames: number) => {
    const frameDuration = 1 / project.fps;
    setCurrentTime((t) => Math.max(0, Math.min(mediaEnd, t + frames * frameDuration)));
  };

  const jumpToStart = () => {
    setCurrentTime(0);
  };

  const jumpToEnd = () => {
    setCurrentTime(mediaEnd);
  };

  const handleTogglePlay = () => {
    if (mediaEnd <= 0) {
      setIsPlaying(false);
      setCurrentTime(0);
      return;
    }
    if (!isPlaying && currentTime >= mediaEnd - 0.01) {
      setCurrentTime(0);
    }
    setIsPlaying(!isPlaying);
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  return (
    <div className="flex flex-col h-full w-full bg-zinc-950 relative overflow-hidden" ref={containerRef}>
      {/* Top canvas info bar */}
      <div className="h-9 px-4 flex items-center justify-between border-b border-zinc-900 bg-zinc-950/80 text-xs text-zinc-300">
        <div className="flex items-center gap-3">
          <span className="font-bold text-sm text-white">Monitor Principal</span>
          <span className="text-zinc-700">|</span>
          <span className="font-mono font-semibold tabular-nums text-zinc-300">{project.width}x{project.height}</span>
          <span className="text-zinc-700">·</span>
          <span className="font-mono font-semibold text-zinc-300">{project.fps} FPS</span>
          <span className="text-zinc-700">·</span>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
            <Zap size={12} />
            <span>GPU Acelerado</span>
          </div>
        </div>

        {/* Aspect Ratio Switcher */}
        <div className="flex items-center gap-1.5">
          <span className="text-zinc-400 text-xs uppercase font-bold mr-1">Formato:</span>
          {(['16:9', '9:16', '1:1', '21:9'] as AspectRatioPreset[]).map((preset) => (
            <button
              key={preset}
              onClick={() => setAspectRatio(preset)}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                (project.aspectRatioPreset || '16:9') === preset
                  ? 'bg-blue-600 text-white font-bold shadow-sm'
                  : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-zinc-800'
              }`}
            >
              {preset}
            </button>
          ))}
        </div>
      </div>


      {/* Main Viewport Stage */}
      <div ref={stageAreaRef} className="flex-1 min-h-0 w-full flex items-center justify-center p-3 relative overflow-hidden bg-black">
        <div 
          className="bg-black shadow-2xl relative border border-zinc-800 rounded-md overflow-hidden shrink-0"
          style={{ width: dimensions.width, height: dimensions.height }}
        >
          <Stage 
            width={dimensions.width} 
            height={dimensions.height} 
            scaleX={scale} 
            scaleY={scale}
          >
            <Layer>
              <Rect width={project.width} height={project.height} fill="#09090b" listening={false} />
              
              {visibleClips.map((clip) => {
                const track = trackMap.get(clip.trackId);
                const isActive =
                  currentTime >= clip.startTime &&
                  currentTime < clip.startTime + clip.duration;
                return (
                  <KonvaClip 
                    key={clip.id} 
                    clip={clip} 
                    isActive={isActive}
                    trackMuted={Boolean(track?.muted)}
                    trackVolume={track?.volume ?? 1}
                    currentTime={currentTime} 
                    isPlaying={isPlaying}
                    playbackSpeed={playbackSpeed}
                  />
                );
              })}

              {/* Safe Margins and Rule of Thirds Guide Overlay */}
              {showGuides && (
                <>
                  {/* Rule of Thirds Grid */}
                  <Line 
                    points={[project.width / 3, 0, project.width / 3, project.height]} 
                    stroke="rgba(56, 189, 248, 0.45)" 
                    strokeWidth={1} 
                    dash={[6, 6]} 
                  />
                  <Line 
                    points={[(project.width / 3) * 2, 0, (project.width / 3) * 2, project.height]} 
                    stroke="rgba(56, 189, 248, 0.45)" 
                    strokeWidth={1} 
                    dash={[6, 6]} 
                  />
                  <Line 
                    points={[0, project.height / 3, project.width, project.height / 3]} 
                    stroke="rgba(56, 189, 248, 0.45)" 
                    strokeWidth={1} 
                    dash={[6, 6]} 
                  />
                  <Line 
                    points={[0, (project.height / 3) * 2, project.width, (project.height / 3) * 2]} 
                    stroke="rgba(56, 189, 248, 0.45)" 
                    strokeWidth={1} 
                    dash={[6, 6]} 
                  />

                  {/* Center Crosshair */}
                  <Line 
                    points={[project.width / 2 - 20, project.height / 2, project.width / 2 + 20, project.height / 2]} 
                    stroke="rgba(244, 63, 94, 0.7)" 
                    strokeWidth={1.5} 
                  />
                  <Line 
                    points={[project.width / 2, project.height / 2 - 20, project.width / 2, project.height / 2 + 20]} 
                    stroke="rgba(244, 63, 94, 0.7)" 
                    strokeWidth={1.5} 
                  />

                  {/* Safe Margin Boundary (90%) */}
                  <Rect 
                    x={project.width * 0.05} 
                    y={project.height * 0.05} 
                    width={project.width * 0.9} 
                    height={project.height * 0.9} 
                    stroke="rgba(255, 255, 255, 0.25)" 
                    strokeWidth={1} 
                    dash={[4, 4]} 
                    listening={false}
                  />
                </>
              )}

              {/* Discreet Timecode Watermark */}
              <KonvaText 
                text={formatTime(currentTime)} 
                x={project.width - 240} 
                y={project.height - 70} 
                fontSize={48} 
                fill="rgba(255, 255, 255, 0.2)" 
                fontFamily="JetBrains Mono, monospace"
                listening={false}
              />
            </Layer>
          </Stage>
        </div>
      </div>
      
      {/* Refined Modern Transport Bar */}
      <div className="h-12 px-4 shrink-0 bg-zinc-950 border-t border-zinc-800/90 flex items-center justify-between z-10">
        {/* Left: Timecode */}
        <div className="flex items-center gap-2">
          <div className="text-white font-mono text-xs font-bold tabular-nums px-2.5 py-1 bg-zinc-900 rounded-md border border-zinc-800/90 shadow-inner">
            {formatTime(currentTime)}
          </div>
          <span className="text-[11px] text-zinc-400 font-mono font-medium">
            / {formatTime(mediaEnd)}
          </span>
        </div>
        
        {/* Center: Playback Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button 
            onClick={jumpToStart}
            className="p-1.5 hover:bg-zinc-800 rounded-full text-zinc-400 hover:text-white transition-colors"
            title="Ir para o Início (Home)"
          >
            <SkipBack size={16} />
          </button>

          <button 
            onClick={() => stepFrame(-1)}
            className="p-1.5 hover:bg-zinc-800 rounded-full text-zinc-400 hover:text-white transition-colors"
            title="Retroceder 1 Frame (←)"
          >
            <ChevronLeft size={18} />
          </button>
          
          <button 
            onClick={handleTogglePlay}
            className={`w-9 h-9 flex items-center justify-center rounded-full transition-all shadow-md active:scale-95 cursor-pointer ${
              isPlaying 
                ? 'bg-amber-500 hover:bg-amber-400 text-black' 
                : 'bg-white hover:bg-zinc-200 text-black'
            }`}
            title="Reproduzir / Pausar (Espaço)"
          >
            {isPlaying ? <Pause size={17} fill="currentColor" /> : <Play size={17} fill="currentColor" className="ml-0.5" />}
          </button>
          
          <button 
            onClick={() => stepFrame(1)}
            className="p-1.5 hover:bg-zinc-800 rounded-full text-zinc-400 hover:text-white transition-colors"
            title="Avançar 1 Frame (→)"
          >
            <ChevronRight size={18} />
          </button>

          <button 
            onClick={jumpToEnd}
            className="p-1.5 hover:bg-zinc-800 rounded-full text-zinc-400 hover:text-white transition-colors"
            title="Ir para o Fim (End)"
          >
            <SkipForward size={16} />
          </button>
        </div>
        
        {/* Right: Studio Utilities */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Playback Speed */}
          <button 
            onClick={() => {
              const speeds = [1, 1.25, 1.5, 2];
              const nextIdx = (speeds.indexOf(playbackSpeed) + 1) % speeds.length;
              setPlaybackSpeed(speeds[nextIdx]);
            }}
            className="px-2 py-0.5 hover:bg-zinc-800 rounded text-xs font-mono font-bold text-zinc-200 hover:text-white transition-colors border border-zinc-800 shadow-sm"
            title="Velocidade de Reprodução"
          >
            {playbackSpeed}x
          </button>

          {/* Loop Toggle */}
          <button 
            onClick={toggleLooping}
            className={`p-1.5 rounded-md transition-colors ${
              isLooping 
                ? 'bg-blue-600/30 text-blue-400 border border-blue-500/40' 
                : 'hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200'
            }`}
            title="Reprodução Contínua (Loop)"
          >
            <Repeat size={16} />
          </button>

          {/* Alignment Guides Toggle */}
          <button 
            onClick={toggleGuides}
            className={`p-1.5 rounded-md transition-colors ${
              showGuides 
                ? 'bg-sky-600/30 text-sky-400 border border-sky-500/40' 
                : 'hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200'
            }`}
            title="Guias de Enquadramento (Regra dos Terços)"
          >
            <Grid size={16} />
          </button>

          {/* Fullscreen */}
          <button 
            onClick={toggleFullscreen}
            className="p-1.5 hover:bg-zinc-800 rounded-md text-zinc-400 hover:text-zinc-200 transition-colors"
            title="Tela Cheia (F)"
          >
            <Maximize size={16} />
          </button>
        </div>
      </div>

    </div>
  );
}

interface KonvaClipProps {
  clip: VideoClip;
  isActive: boolean;
  trackMuted: boolean;
  trackVolume: number;
  currentTime: number;
  isPlaying: boolean;
  playbackSpeed: number;
}

let sharedAudioCtx: AudioContext | null = null;
function getSharedAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!sharedAudioCtx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctor) {
      sharedAudioCtx = new Ctor();
    }
  }
  return sharedAudioCtx;
}

function canUseWebAudioGain(url: string): boolean {
  if (typeof window === 'undefined') return false;
  return (
    url.startsWith('blob:') ||
    url.startsWith('data:') ||
    url.startsWith('/') ||
    url.startsWith(window.location.origin)
  );
}

function KonvaClip({
  clip,
  isActive,
  trackMuted,
  trackVolume,
  currentTime,
  isPlaying,
  playbackSpeed,
}: KonvaClipProps) {
  const { assets, setSelectedClip, updateClip } = useVideoStore();
  const asset = assets.find(a => a.id === clip.assetId);
  const assetId = asset?.id;
  const assetUrl = asset?.url;
  const assetType = asset?.type;

  const [mediaElement, setMediaElement] = useState<HTMLImageElement | HTMLVideoElement | null>(null);
  const mediaRef = useRef<HTMLVideoElement | HTMLAudioElement | null>(null);
  const imageRef = useRef<any>(null);
  const textRef = useRef<any>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const sourceNodeRef = useRef<MediaElementAudioSourceNode | null>(null);

  useEffect(() => {
    if (clip.type !== 'text' || typeof document === 'undefined' || !('fonts' in document)) return;
    const family = clip.fontFamily || 'Plus Jakarta Sans';
    const weight = clip.fontWeight === 'bold' ? '700' : '400';
    const style = clip.fontStyle === 'italic' ? 'italic' : 'normal';
    const fontSpec = `${style} ${weight} ${clip.fontSize || 48}px "${family}"`;
    document.fonts.load(fontSpec).then(() => {
      textRef.current?.getLayer()?.batchDraw();
    }).catch(() => {});
  }, [clip.type, clip.fontFamily, clip.fontWeight, clip.fontStyle, clip.fontSize]);

  const latestStateRef = useRef({
    currentTime,
    isPlaying,
    isActive,
    trackMuted,
    trackVolume,
    clipStartTime: clip.startTime,
    clipSpeed: clip.speed,
    clipOffset: clip.offset,
    clipMuted: clip.muted,
    clipVolume: clip.volume,
    playbackSpeed,
  });

  useEffect(() => {
    latestStateRef.current = {
      currentTime,
      isPlaying,
      isActive,
      trackMuted,
      trackVolume,
      clipStartTime: clip.startTime,
      clipSpeed: clip.speed,
      clipOffset: clip.offset,
      clipMuted: clip.muted,
      clipVolume: clip.volume,
      playbackSpeed,
    };
  });

  // Initialize and preload media ONCE per asset (never recreate on currentTime changes!)
  useEffect(() => {
    if (!assetId || !assetUrl || !assetType) {
      return;
    }

    let isCancelled = false;

    if (assetType === 'image') {
      const img = new window.Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (!isCancelled) {
          setMediaElement(img);
          requestAnimationFrame(() => {
            imageRef.current?.getLayer()?.batchDraw();
          });
        }
      };
      img.src = assetUrl;
      return () => {
        isCancelled = true;
        setMediaElement(null);
      };
    }

    if (assetType === 'video' || assetType === 'audio') {
      const el = document.createElement(assetType);
      el.crossOrigin = 'anonymous';
      el.preload = 'auto';
      if (el instanceof HTMLVideoElement) {
        el.playsInline = true;
      }
      mediaRef.current = el;

      const syncOnReady = () => {
        if (isCancelled) return;
        const latest = latestStateRef.current;

        if (assetType === 'video' && el.readyState >= 2) {
          setMediaElement(el as HTMLVideoElement);
        }

        const effectiveMuted = latest.clipMuted || latest.trackMuted;
        el.muted = effectiveMuted;
        el.volume = Math.max(0, Math.min(1, latest.clipVolume * latest.trackVolume));
        el.playbackRate = latest.clipSpeed * latest.playbackSpeed;

        const mediaTime = Math.max(
          0,
          (latest.currentTime - latest.clipStartTime) * latest.clipSpeed + latest.clipOffset
        );
        if (Math.abs(el.currentTime - mediaTime) > 0.05) {
          try {
            el.currentTime = mediaTime;
          } catch {
            // ignore seek before metadata settles
          }
        }

        if (latest.isPlaying && latest.isActive && el.paused) {
          el.play().catch(() => {
            if (assetType === 'video') {
              el.muted = true;
              el.play().catch(() => {});
            }
          });
        }

        requestAnimationFrame(() => {
          imageRef.current?.getLayer()?.batchDraw();
        });
      };

      const handleSeeked = () => {
        if (!isCancelled) {
          imageRef.current?.getLayer()?.batchDraw();
        }
      };

      el.addEventListener('loadeddata', syncOnReady);
      el.addEventListener('canplay', syncOnReady);
      el.addEventListener('seeked', handleSeeked);
      el.src = assetUrl;
      el.load();

      return () => {
        isCancelled = true;
        el.removeEventListener('loadeddata', syncOnReady);
        el.removeEventListener('canplay', syncOnReady);
        el.removeEventListener('seeked', handleSeeked);
        el.pause();
        el.removeAttribute('src');
        el.load();
        if (sourceNodeRef.current) {
          try {
            sourceNodeRef.current.disconnect();
          } catch {
            // ignore disconnect errors
          }
          sourceNodeRef.current = null;
        }
        if (gainNodeRef.current) {
          try {
            gainNodeRef.current.disconnect();
          } catch {
            // ignore disconnect errors
          }
          gainNodeRef.current = null;
        }
        if (mediaRef.current === el) {
          mediaRef.current = null;
        }
        setMediaElement(null);
      };
    }
  }, [assetId, assetUrl, assetType]);

  // Sync media time, audio levels, play/pause, and force Konva redraw during playback
  useEffect(() => {
    const media = mediaRef.current;
    if (!media) {
      if (isActive && imageRef.current) {
        imageRef.current.getLayer()?.batchDraw();
      }
      return;
    }

    const mediaTime = Math.max(0, (currentTime - clip.startTime) * clip.speed + clip.offset);

    if (isActive) {
      let fadeFactor = 1;
      const relativeTime = currentTime - clip.startTime;

      if (clip.fadeInDuration && clip.fadeInDuration > 0 && relativeTime < clip.fadeInDuration) {
        fadeFactor = relativeTime / clip.fadeInDuration;
      } else if (
        clip.fadeOutDuration &&
        clip.fadeOutDuration > 0 &&
        clip.duration - relativeTime < clip.fadeOutDuration
      ) {
        fadeFactor = Math.max(0, (clip.duration - relativeTime) / clip.fadeOutDuration);
      }

      const effectiveMuted = clip.muted || trackMuted;
      if (media.muted !== effectiveMuted) media.muted = effectiveMuted;

      const targetVolume = Math.max(0, clip.volume * trackVolume * fadeFactor);

      // Use Web Audio GainNode lazily when volume boost (> 100%) is requested on local/CORS-safe media
      if (!gainNodeRef.current && targetVolume > 1 && assetUrl && canUseWebAudioGain(assetUrl)) {
        const ctx = getSharedAudioContext();
        if (ctx) {
          try {
            const source = ctx.createMediaElementSource(media);
            const gainNode = ctx.createGain();
            source.connect(gainNode);
            gainNode.connect(ctx.destination);
            sourceNodeRef.current = source;
            gainNodeRef.current = gainNode;
          } catch {
            // Fallback to native HTMLMediaElement volume clamping
          }
        }
      }

      if (gainNodeRef.current) {
        if (isPlaying && sharedAudioCtx?.state === 'suspended') {
          sharedAudioCtx.resume().catch(() => {});
        }
        media.volume = 1;
        gainNodeRef.current.gain.value = effectiveMuted ? 0 : targetVolume;
      } else {
        const clampedVolume = Math.max(0, Math.min(1, targetVolume));
        if (Math.abs(media.volume - clampedVolume) > 0.01) media.volume = clampedVolume;
      }

      const effectiveRate = clip.speed * playbackSpeed;
      if (media.playbackRate !== effectiveRate) media.playbackRate = effectiveRate;

      if (isPlaying) {
        if (Math.abs(media.currentTime - mediaTime) > 0.25) {
          try {
            media.currentTime = mediaTime;
          } catch {
            // ignore seek if not ready
          }
        }
        if (media.paused && media.readyState >= 2) {
          media.play().catch(() => {
            if (media instanceof HTMLVideoElement) {
              media.muted = true;
              media.play().catch(() => {});
            }
          });
        }
      } else {
        if (Math.abs(media.currentTime - mediaTime) > 0.04) {
          try {
            media.currentTime = mediaTime;
          } catch {
            // ignore seek if not ready
          }
        }
        if (!media.paused) {
          media.pause();
        }
      }
    } else {
      if (!media.paused) {
        media.pause();
      }
    }

    if (isActive && media instanceof HTMLVideoElement && imageRef.current) {
      imageRef.current.getLayer()?.batchDraw();
    }
  }, [
    isActive,
    assetUrl,
    mediaElement,
    currentTime,
    isPlaying,
    trackMuted,
    trackVolume,
    clip.startTime,
    clip.duration,
    clip.offset,
    clip.speed,
    clip.muted,
    clip.volume,
    clip.fadeInDuration,
    clip.fadeOutDuration,
    playbackSpeed,
  ]);

  // Transition and Transform calculations
  const relativeTime = currentTime - clip.startTime;
  let currentOpacity = clip.opacity;
  let currentX = clip.x;
  let currentY = clip.y;
  let currentScale = clip.scale;

  // Transition In
  if (clip.transitionIn && relativeTime < clip.transitionIn.duration) {
    const progress = Math.max(0, Math.min(1, relativeTime / clip.transitionIn.duration));
    const type = clip.transitionIn.type;

    if (type === 'crossfade' || type === 'fade-to-black') currentOpacity *= progress;
    if (type === 'zoom') currentScale *= progress;
    
    if (type === 'wipe-left') currentX += (1 - progress) * clip.width;
    if (type === 'wipe-right') currentX -= (1 - progress) * clip.width;
    if (type === 'wipe-up') currentY += (1 - progress) * clip.height;
    if (type === 'wipe-down') currentY -= (1 - progress) * clip.height;
  }

  // Transition Out
  const timeToEnd = clip.duration - relativeTime;
  if (clip.transitionOut && timeToEnd < clip.transitionOut.duration) {
    const progress = Math.max(0, Math.min(1, timeToEnd / clip.transitionOut.duration));
    const type = clip.transitionOut.type;

    if (type === 'crossfade' || type === 'fade-to-black' || type === 'fade-to-white') {
      currentOpacity *= progress;
    } else if (type === 'wipe-left') {
      currentX -= (1 - progress) * clip.width;
    } else if (type === 'wipe-right') {
      currentX += (1 - progress) * clip.width;
    } else if (type === 'wipe-up') {
      currentY -= (1 - progress) * clip.height;
    } else if (type === 'wipe-down') {
      currentY += (1 - progress) * clip.height;
    } else if (type === 'zoom') {
      currentScale *= progress;
    }
  }

  const getClipFunc = useCallback((ctx: any) => {
    if (clip.transitionIn && relativeTime < clip.transitionIn.duration) {
      const progress = relativeTime / clip.transitionIn.duration;
      const type = clip.transitionIn.type;
      
      if (type === 'funnel') {
        const radius = (Math.max(clip.width, clip.height) / 1.5) * progress;
        ctx.arc(clip.width / 2, clip.height / 2, Math.max(0, radius), 0, Math.PI * 2, false);
        return;
      }
      
      if (type === 'puzzle') {
        const cols = 5;
        const rows = 3;
        const blockW = clip.width / cols;
        const blockH = clip.height / rows;
        const total = cols * rows;
        const count = Math.ceil(progress * total);
        for (let i = 0; i < count; i++) {
          const r = Math.floor(i / cols);
          const c = i % cols;
          ctx.rect(c * blockW, r * blockH, blockW, blockH);
        }
        return;
      }
      
      if (type === 'star') {
        const cx = clip.width / 2;
        const cy = clip.height / 2;
        const spikes = 5;
        const outerRadius = (Math.max(clip.width, clip.height) / 1.5) * progress;
        const innerRadius = outerRadius / 2.5;
        
        let rot = (Math.PI / 2) * 3;
        let x = cx;
        let y = cy;
        const step = Math.PI / spikes;

        ctx.moveTo(cx, cy - outerRadius);
        for (let i = 0; i < spikes; i++) {
          x = cx + Math.cos(rot) * outerRadius;
          y = cy + Math.sin(rot) * outerRadius;
          ctx.lineTo(x, y);
          rot += step;

          x = cx + Math.cos(rot) * innerRadius;
          y = cy + Math.sin(rot) * innerRadius;
          ctx.lineTo(x, y);
          rot += step;
        }
        ctx.lineTo(cx, cy - outerRadius);
        ctx.closePath();
        return;
      }
    }

    if (clip.transitionOut && timeToEnd < clip.transitionOut.duration) {
      const progress = timeToEnd / clip.transitionOut.duration;
      const type = clip.transitionOut.type;
      
      if (type === 'funnel') {
        const radius = (Math.max(clip.width, clip.height) / 1.5) * progress;
        ctx.arc(clip.width / 2, clip.height / 2, Math.max(0, radius), 0, Math.PI * 2, false);
        return;
      }

      if (type === 'puzzle') {
        const cols = 5;
        const rows = 3;
        const blockW = clip.width / cols;
        const blockH = clip.height / rows;
        const total = cols * rows;
        const count = Math.ceil(progress * total);
        for (let i = 0; i < count; i++) {
          const r = Math.floor(i / cols);
          const c = i % cols;
          ctx.rect(c * blockW, r * blockH, blockW, blockH);
        }
        return;
      }

      if (type === 'star') {
        const cx = clip.width / 2;
        const cy = clip.height / 2;
        const spikes = 5;
        const outerRadius = (Math.max(clip.width, clip.height) / 1.5) * progress;
        const innerRadius = outerRadius / 2.5;
        
        let rot = (Math.PI / 2) * 3;
        let x = cx;
        let y = cy;
        const step = Math.PI / spikes;

        ctx.moveTo(cx, cy - outerRadius);
        for (let i = 0; i < spikes; i++) {
          x = cx + Math.cos(rot) * outerRadius;
          y = cy + Math.sin(rot) * outerRadius;
          ctx.lineTo(x, y);
          rot += step;

          x = cx + Math.cos(rot) * innerRadius;
          y = cy + Math.sin(rot) * innerRadius;
          ctx.lineTo(x, y);
          rot += step;
        }
        ctx.lineTo(cx, cy - outerRadius);
        ctx.closePath();
        return;
      }
    }

    ctx.rect(0, 0, clip.width, clip.height);
  }, [clip.transitionIn, clip.transitionOut, clip.width, clip.height, relativeTime, timeToEnd]);

  if (!isActive) return null;

  if (clip.type === 'text') {
    const rawText = clip.text || 'Texto';
    const displayText = clip.textTransform === 'uppercase' ? rawText.toUpperCase() : rawText;
    const isBold = clip.fontWeight === 'bold';
    const isItalic = clip.fontStyle === 'italic';
    const konvaFontStyle =
      isBold && isItalic ? 'bold italic' : isBold ? 'bold' : isItalic ? 'italic' : 'normal';
    const boxWidth = Math.max(120, clip.width || 640);
    const boxHeight = Math.max(48, clip.height || 120);
    const hasShadow = Boolean(clip.textShadow);
    const strokeWidth = clip.strokeWidth ?? 0;

    return (
      <Group
        x={currentX}
        y={currentY}
        rotation={clip.rotation || 0}
        scaleX={currentScale}
        scaleY={currentScale}
        opacity={currentOpacity}
        draggable
        onClick={() => {
          setSelectedClip(clip.id);
          window.dispatchEvent(new CustomEvent('vtps-open-text-tab'));
        }}
        onTap={() => {
          setSelectedClip(clip.id);
          window.dispatchEvent(new CustomEvent('vtps-open-text-tab'));
        }}
        onDblClick={() => {
          setSelectedClip(clip.id);
          window.dispatchEvent(new CustomEvent('vtps-open-text-tab'));
        }}
        onDblTap={() => {
          setSelectedClip(clip.id);
          window.dispatchEvent(new CustomEvent('vtps-open-text-tab'));
        }}
        onDragEnd={(e) => {
          updateClip(clip.id, { x: e.target.x(), y: e.target.y() });
        }}
      >
        {clip.backgroundColor && (
          <Rect
            x={0}
            y={0}
            width={boxWidth}
            height={boxHeight}
            fill={clip.backgroundColor}
            cornerRadius={14}
            opacity={0.85}
          />
        )}
        <KonvaText
          ref={textRef}
          text={displayText}
          x={0}
          y={0}
          width={boxWidth}
          padding={clip.backgroundColor ? 16 : 0}
          fontSize={clip.fontSize || 48}
          fontFamily={clip.fontFamily || 'Plus Jakarta Sans'}
          fontStyle={konvaFontStyle}
          textDecoration={clip.textDecoration === 'underline' ? 'underline' : ''}
          letterSpacing={clip.letterSpacing ?? 0}
          fill={clip.color || '#ffffff'}
          stroke={strokeWidth > 0 ? (clip.strokeColor || '#000000') : undefined}
          strokeWidth={strokeWidth}
          fillAfterStrokeEnabled={true}
          shadowEnabled={hasShadow}
          shadowColor={clip.textShadowColor || 'rgba(0,0,0,0.85)'}
          shadowBlur={hasShadow ? 12 : 0}
          shadowOffsetX={hasShadow ? 3 : 0}
          shadowOffsetY={hasShadow ? 4 : 0}
          align={clip.textAlign || 'center'}
        />
      </Group>
    );
  }

  if (clip.type === 'audio') return null;

  if (!mediaElement) {
    return (
      <Rect 
        x={currentX}
        y={currentY}
        width={clip.width || 640}
        height={clip.height || 360}
        fill="#18181b"
        opacity={currentOpacity}
        cornerRadius={8}
      />
    );
  }

  const hasActiveMaskTransition =
    (clip.transitionIn &&
      relativeTime < clip.transitionIn.duration &&
      (clip.transitionIn.type === 'funnel' ||
        clip.transitionIn.type === 'puzzle' ||
        clip.transitionIn.type === 'star')) ||
    (clip.transitionOut &&
      timeToEnd < clip.transitionOut.duration &&
      (clip.transitionOut.type === 'funnel' ||
        clip.transitionOut.type === 'puzzle' ||
        clip.transitionOut.type === 'star'));

  return (
    <Group
      x={currentX}
      y={currentY}
      scaleX={currentScale}
      scaleY={currentScale}
      rotation={clip.rotation}
      opacity={currentOpacity}
      clipFunc={hasActiveMaskTransition ? getClipFunc : undefined}
      draggable
    >
      <KonvaImage 
        ref={imageRef}
        image={mediaElement}
        x={0}
        y={0}
        width={clip.width}
        height={clip.height}
      />
    </Group>
  );
}
