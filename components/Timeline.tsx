'use client';

import React, { useRef, useState, useEffect } from 'react';
import { 
  Scissors, 
  Copy, 
  Trash2, 
  Lock, 
  Unlock, 
  Eye, 
  EyeOff,
  ZoomIn,
  ZoomOut,
  MousePointer2,
  Image as ImageIcon,
  Play,
  Pause,
  Timer,
  ArrowLeftRight
} from 'lucide-react';
import { useVideoStore } from '@/store/useVideoStore';
import { Track, VideoClip, TransitionType } from '@/types/video';
import { motion } from 'motion/react';

export function Timeline() {
  const { 
    project, 
    assets,
    currentTime, 
    setCurrentTime, 
    zoomLevel, 
    setZoomLevel, 
    addClip, 
    updateClip, 
    removeClip, 
    setSelectedClip, 
    selectedClipId,
    isPlaying,
    setIsPlaying
  } = useVideoStore();
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if user is typing in an input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedClipId) removeClip(selectedClipId);
      }
      if (e.key === ' ') {
        e.preventDefault();
        setIsPlaying(!isPlaying);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedClipId, isPlaying, removeClip, setIsPlaying]);

  const duration = project.duration;
  const pixelsPerSecond = zoomLevel;
  const totalWidth = duration * pixelsPerSecond;

  const handleTimelineClick = (e: React.MouseEvent) => {
    // Only deselect if clicking the background area directly
    if (e.target !== e.currentTarget) return;

    if (scrollRef.current) {
      const rect = scrollRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left + scrollRef.current.scrollLeft;
      const time = x / pixelsPerSecond;
      setCurrentTime(Math.min(duration, Math.max(0, time)));
      setSelectedClip(null);
    }
  };

  const handleDrop = (e: React.DragEvent, trackId: string) => {
    e.preventDefault();
    const assetId = e.dataTransfer.getData('assetId');
    const allAssets = e.dataTransfer.getData('allAssets') === 'true';
    
    if (!assetId && !allAssets) return;

    const assetsToDrop = allAssets ? assets : assets.filter(a => a.id === assetId);
    if (assetsToDrop.length === 0) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left + (scrollRef.current?.scrollLeft || 0);
    const dropStartTime = x / pixelsPerSecond;

    let currentStartTime = dropStartTime;

    assetsToDrop.forEach((asset, index) => {
      const clipDuration = asset.duration || 5;
      
      // For multiple assets, we don't snap perfectly yet, we just stack them
      // But for single asset, we keep the original snapping logic if we want
      // Actually, let's just use the currentStartTime and increment it
      
      const id = crypto.randomUUID();
      const newClip: VideoClip = {
        id,
        assetId: asset.id,
        type: asset.type,
        startTime: Math.max(0, currentStartTime),
        duration: clipDuration,
        offset: 0,
        trackId,
        zIndex: 1,
        x: 0,
        y: 0,
        width: project.width,
        height: project.height,
        scale: 1,
        rotation: 0,
        opacity: 1,
        volume: 1,
        speed: 1,
        muted: false,
        fadeIn: 0,
        fadeOut: 0,
        brightness: 1,
        contrast: 1,
        saturation: 1,
        effects: []
      };
      
      addClip(newClip);
      currentStartTime += clipDuration;
    });
  };

  return (
    <div className="flex flex-col h-full select-none">
      {/* Timeline Toolbar */}
      <div className="h-10 border-b border-zinc-800 flex items-center justify-between px-4 bg-zinc-900">
        <div className="flex items-center gap-1">
          <ToolbarButton 
            icon={isPlaying ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" />} 
            onClick={() => setIsPlaying(!isPlaying)}
            active={isPlaying}
          />
          <div className="h-4 w-px bg-zinc-800 mx-1" />
          <ToolbarButton icon={<MousePointer2 size={16} />} active />
          <ToolbarButton icon={<Scissors size={16} />} />
          <div className="h-4 w-px bg-zinc-800 mx-1" />
          <ToolbarButton icon={<Copy size={16} />} />
          <ToolbarButton icon={<Trash2 size={16} />} onClick={() => selectedClipId && removeClip(selectedClipId)} />
          <div className="h-4 w-px bg-zinc-800 mx-1" />
          <ToolbarButton 
            icon={<Timer size={16} />} 
            onClick={() => {
              const selected = project.clips.find(c => c.id === selectedClipId);
              if (selected) setCurrentTime(selected.startTime);
            }} 
            title="Ir para o início do clip selecionado"
          />
        </div>
        
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3">
            <button onClick={() => setZoomLevel(zoomLevel - 20)} className="p-1 hover:bg-zinc-800 rounded text-zinc-400 hover:text-white transition-colors" title="Zoom Out">
              <ZoomOut size={14} />
            </button>
            <input 
              type="range" 
              min="10" 
              max="500" 
              value={zoomLevel} 
              onChange={(e) => setZoomLevel(parseInt(e.target.value))}
              className="w-24 h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-blue-600"
            />
            <button onClick={() => setZoomLevel(zoomLevel + 20)} className="p-1 hover:bg-zinc-800 rounded text-zinc-400 hover:text-white transition-colors" title="Zoom In">
              <ZoomIn size={14} />
            </button>
            <div className="text-[10px] font-mono text-zinc-500 w-10 text-right">{Math.round(zoomLevel)}%</div>
          </div>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Track Headers */}
        <div className="w-48 flex flex-col bg-zinc-900 border-r border-zinc-800 z-10 shadow-xl">
          <div className="h-8 border-b border-zinc-800 flex items-center px-4 text-[10px] text-zinc-500 font-bold uppercase tracking-wider bg-zinc-900/50">
            Trilhas
          </div>
          {project.tracks.map((track) => (
            <TrackHeader key={track.id} track={track} />
          ))}
        </div>

        {/* Timeline Tracks Area */}
        <div 
          ref={scrollRef}
          className="flex-1 overflow-x-auto overflow-y-hidden relative bg-zinc-950 timeline-scrollbar"
          onClick={handleTimelineClick}
        >
          {/* Ruler */}
          <div className="h-8 border-b border-zinc-800 bg-zinc-900 relative sticky top-0 z-20" style={{ width: totalWidth }}>
            {(() => {
              // Calculate dynamic step based on zoom
              let step = 1;
              if (zoomLevel < 30) step = 10;
              else if (zoomLevel < 60) step = 5;
              else if (zoomLevel < 150) step = 1;
              else step = 1;

              const marks = [];
              for (let i = 0; i < duration; i += step) {
                const minutes = Math.floor(i / 60);
                const seconds = Math.floor(i % 60);
                const timeStr = minutes > 0 ? `${minutes}:${seconds.toString().padStart(2, '0')}` : `${seconds}s`;
                
                marks.push(
                  <div 
                    key={i} 
                    className="absolute top-0 bottom-0 border-l border-zinc-800 flex items-end pb-1 px-1"
                    style={{ left: i * pixelsPerSecond }}
                  >
                    <span className="text-[9px] text-zinc-500 font-mono">{timeStr}</span>
                  </div>
                );
              }
              return marks;
            })()}
          </div>

          {/* Track Rows */}
          <div className="relative" style={{ width: totalWidth }}>
            {project.tracks.map((track) => (
              <div 
                key={track.id} 
                className="h-14 border-b border-zinc-900/50 relative"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => handleDrop(e, track.id)}
              >
                {project.clips
                  .filter(clip => clip.trackId === track.id)
                  .map(clip => (
                    <TimelineClip 
                      key={clip.id} 
                      clip={clip} 
                      pixelsPerSecond={pixelsPerSecond} 
                      isSelected={selectedClipId === clip.id}
                      onClick={() => setSelectedClip(clip.id)}
                    />
                  ))
                }
              </div>
            ))}
            
            {/* Playhead */}
            <div 
              className="absolute top-0 bottom-0 w-px bg-red-500 z-30 pointer-events-none"
              style={{ left: currentTime * pixelsPerSecond }}
            >
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3 h-3 bg-red-500 rotate-45" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ToolbarButton({ icon, active, onClick, title }: { icon: React.ReactNode; active?: boolean; onClick?: () => void; title?: string }) {
  return (
    <button 
      onClick={onClick}
      title={title}
      className={`p-1.5 rounded transition-colors ${active ? 'bg-blue-600 text-white' : 'hover:bg-zinc-800 text-zinc-400 hover:text-white'}`}
    >
      {icon}
    </button>
  );
}

function TrackHeader({ track }: { track: Track }) {
  return (
    <div className="h-14 border-b border-zinc-800 flex flex-col justify-center px-4 gap-1">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-zinc-300">{track.name}</span>
        <div className="flex items-center gap-1">
          <button className="p-1 hover:bg-zinc-800 rounded text-zinc-500 hover:text-zinc-300">
            {track.locked ? <Lock size={12} /> : <Unlock size={12} />}
          </button>
          <button className="p-1 hover:bg-zinc-800 rounded text-zinc-500 hover:text-zinc-300">
            {track.visible ? <Eye size={12} /> : <EyeOff size={12} />}
          </button>
        </div>
      </div>
      <div className="h-1 w-full bg-zinc-800 rounded-full overflow-hidden">
        <div className="h-full bg-zinc-700 w-1/2" />
      </div>
    </div>
  );
}

function TimelineClip({ clip, pixelsPerSecond, isSelected, onClick }: { clip: VideoClip; pixelsPerSecond: number; isSelected: boolean; onClick: () => void }) {
  const { updateClip, assets, project, setSelectedClip } = useVideoStore();
  const asset = assets.find(a => a.id === clip.assetId);
  const [isDragging, setIsDragging] = useState(false);
  const startDragX = useRef(0);
  const startClipTime = useRef(0);
  const hasMoved = useRef(false);

  const wasSelectedOnMouseDown = useRef(false);

  const handleMouseDown = (e: React.MouseEvent) => {
    e.stopPropagation();
    wasSelectedOnMouseDown.current = isSelected;
    
    // Select immediately on mouse down if not selected
    if (!isSelected) {
      onClick();
    }
    
    setIsDragging(true);
    hasMoved.current = false;
    startDragX.current = e.clientX;
    startClipTime.current = clip.startTime;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const deltaX = moveEvent.clientX - startDragX.current;
      if (Math.abs(deltaX) > 3) {
        hasMoved.current = true;
      }
      
      const deltaTime = deltaX / pixelsPerSecond;
      const startTimeRaw = startClipTime.current + deltaTime;
      
      // Snapping logic
      const snapThreshold = 10 / pixelsPerSecond; // 10 pixels snapping threshold
      let newStartTime = startTimeRaw;
      
      const snapPoints = [0];
      project.clips.forEach(c => {
        if (c.id === clip.id) return; // Don't snap to self
        snapPoints.push(c.startTime);
        snapPoints.push(c.startTime + c.duration);
      });

      let minDelta = snapThreshold;
      snapPoints.forEach(point => {
        const deltaStart = Math.abs(startTimeRaw - point);
        const deltaEnd = Math.abs((startTimeRaw + clip.duration) - point);

        if (deltaStart < minDelta) {
          minDelta = deltaStart;
          newStartTime = point;
        } else if (deltaEnd < minDelta) {
          minDelta = deltaEnd;
          newStartTime = point - clip.duration;
        }
      });

      newStartTime = Math.max(0, Math.min(project.duration - clip.duration, newStartTime));
      updateClip(clip.id, { startTime: newStartTime });
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    // Toggle: if it was already selected on mouse down and user just clicked (didn't drag), then deselect
    if (wasSelectedOnMouseDown.current && !hasMoved.current) {
      setSelectedClip(null);
    }
  };

  return (
    <div 
      onMouseDown={handleMouseDown}
      onClick={handleClick}
      className={`absolute top-1 h-12 rounded-md border flex flex-col overflow-hidden transition-all duration-75 cursor-grab active:cursor-grabbing ${
        isSelected ? 'border-blue-500 bg-blue-500/20 ring-1 ring-blue-500 z-10' : 'border-zinc-700 bg-zinc-800 hover:border-zinc-600'
      } ${isDragging ? 'opacity-80 scale-[0.98]' : ''}`}
      style={{ 
        left: clip.startTime * pixelsPerSecond, 
        width: clip.duration * pixelsPerSecond 
      }}
    >
      <div className="flex-1 flex items-center px-2 gap-2 overflow-hidden relative">
        {clip.type === 'video' ? <Scissors size={10} className="shrink-0" /> : <ImageIcon size={10} className="shrink-0" />}
        <span className="text-[10px] font-medium truncate text-zinc-300">{asset?.name || 'Clip'}</span>
        
      {/* Transition Out indicator */}
      {clip.transitionOut && clip.transitionOut.type !== 'none' ? (
        <div className="absolute right-0 top-0 bottom-0 w-6 bg-gradient-to-l from-blue-600/40 to-transparent flex items-center justify-end pr-1">
          <ArrowLeftRight size={10} className="text-blue-300" />
        </div>
      ) : isSelected && (
        <button 
          onClick={(e) => {
            e.stopPropagation();
            updateClip(clip.id, { transitionOut: { type: 'crossfade', duration: 1 } });
          }}
          className="absolute right-0 top-0 bottom-0 w-4 hover:bg-white/20 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity"
          title="Adicionar Transição de Saída"
        >
          <ArrowLeftRight size={8} />
        </button>
      )}

      {/* Transition In indicator */}
      {clip.transitionIn && clip.transitionIn.type !== 'none' ? (
        <div className="absolute left-0 top-0 bottom-0 w-6 bg-gradient-to-r from-blue-600/40 to-transparent flex items-center justify-start pl-1">
          <ArrowLeftRight size={10} className="text-blue-300" />
        </div>
      ) : isSelected && (
        <button 
          onClick={(e) => {
            e.stopPropagation();
            updateClip(clip.id, { transitionIn: { type: 'crossfade', duration: 1 } });
          }}
          className="absolute left-0 top-0 bottom-0 w-4 hover:bg-white/20 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity"
          title="Adicionar Transição de Entrada"
        >
          <ArrowLeftRight size={8} />
        </button>
      )}
      </div>
      
      {/* Waveform placeholder for audio */}
      {clip.type === 'audio' && (
        <div className="h-4 flex items-end gap-0.5 px-1 pb-0.5 overflow-hidden">
          {Array.from({ length: 20 }).map((_, i) => (
            <div key={i} className="bg-blue-400/30 w-1 rounded-t-sm" style={{ height: `${(i * 7 + 23) % 100}%` }} />
          ))}
        </div>
      )}
      
      {/* Resizers */}
      {isSelected && (
        <>
          <div className="absolute top-0 left-0 bottom-0 w-1.5 cursor-ew-resize hover:bg-blue-400" />
          <div className="absolute top-0 right-0 bottom-0 w-1.5 cursor-ew-resize hover:bg-blue-400" />
        </>
      )}
    </div>
  );
}
