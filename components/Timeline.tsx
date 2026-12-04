'use client';

import React, { useRef, useState, useEffect, useCallback } from 'react';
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
  ArrowLeftRight,
  Magnet,
  Maximize2,
  Plus,
  Volume2,
  VolumeX,
  Undo2,
  Redo2,
  SplitSquareVertical,
  Type,
  Pencil
} from 'lucide-react';
import { useVideoStore } from '@/store/useVideoStore';
import { Track, VideoClip, MediaType, getAspectFitRect } from '@/types/video';

export function Timeline() {
  const { 
    project, 
    assets,
    currentTime, 
    setCurrentTime, 
    zoomLevel, 
    setZoomLevel, 
    addClip,
    requestAddClips, 
    updateClip, 
    removeClip, 
    splitClip,
    duplicateClip,
    setSelectedClip, 
    selectedClipId,
    isPlaying,
    setIsPlaying,
    isSnappingEnabled,
    toggleSnapping,
    undo,
    redo,
    history,
    future,
    addTrack,
    defaultImageDuration
  } = useVideoStore();

  const scrollRef = useRef<HTMLDivElement>(null);
  const trackHeadersRef = useRef<HTMLDivElement>(null);
  const isSyncingScrollRef = useRef(false);
  const [hoverRulerTime, setHoverRulerTime] = useState<number | null>(null);
  const [hoverRulerX, setHoverRulerX] = useState<number | null>(null);

  const syncScrollFromHeaders = () => {
    if (isSyncingScrollRef.current || !trackHeadersRef.current || !scrollRef.current) return;
    isSyncingScrollRef.current = true;
    scrollRef.current.scrollTop = trackHeadersRef.current.scrollTop;
    requestAnimationFrame(() => {
      isSyncingScrollRef.current = false;
    });
  };

  const syncScrollFromTimeline = () => {
    if (isSyncingScrollRef.current || !trackHeadersRef.current || !scrollRef.current) return;
    isSyncingScrollRef.current = true;
    trackHeadersRef.current.scrollTop = scrollRef.current.scrollTop;
    requestAnimationFrame(() => {
      isSyncingScrollRef.current = false;
    });
  };

  // Keyboard Shortcuts for professional editing feel
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedClipId) removeClip(selectedClipId);
      } else if (e.key === ' ') {
        e.preventDefault();
        const mediaEnd = project.clips.length > 0
          ? Math.max(...project.clips.map(c => c.startTime + c.duration))
          : 0;
        if (mediaEnd <= 0) {
          setIsPlaying(false);
          setCurrentTime(0);
          return;
        }
        if (!isPlaying && currentTime >= mediaEnd - 0.01) {
          setCurrentTime(0);
        }
        setIsPlaying(!isPlaying);
      } else if ((e.key === 'c' || e.key === 'C') && !e.ctrlKey && !e.metaKey) {
        // Cut / Split at playhead
        if (selectedClipId) {
          splitClip(selectedClipId, currentTime);
        } else {
          // Find clip under playhead
          const underClip = project.clips.find(c => currentTime > c.startTime && currentTime < c.startTime + c.duration);
          if (underClip) splitClip(underClip.id, currentTime);
        }
      } else if ((e.key === 'd' || e.key === 'D') && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        if (selectedClipId) duplicateClip(selectedClipId);
      } else if ((e.key === 'z' || e.key === 'Z') && (e.ctrlKey || e.metaKey) && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if (((e.key === 'z' || e.key === 'Z') && (e.ctrlKey || e.metaKey) && e.shiftKey) || ((e.key === 'y' || e.key === 'Y') && (e.ctrlKey || e.metaKey))) {
        e.preventDefault();
        redo();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedClipId, isPlaying, currentTime, project.clips, removeClip, setCurrentTime, setIsPlaying, splitClip, duplicateClip, undo, redo]);

  const mediaEnd = project.clips.length > 0
    ? Math.max(...project.clips.map(c => c.startTime + c.duration))
    : 0;
  const duration = Math.max(project.duration, 30);
  const pixelsPerSecond = zoomLevel;
  const totalWidth = duration * pixelsPerSecond;

  const handleTimelineClick = (e: React.MouseEvent) => {
    if (e.target !== e.currentTarget && (e.target as HTMLElement).getAttribute('data-bg') !== 'true') return;

    if (scrollRef.current) {
      const rect = scrollRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left + scrollRef.current.scrollLeft;
      const time = x / pixelsPerSecond;
      setCurrentTime(Math.min(mediaEnd, Math.max(0, time)));
      setSelectedClip(null);
    }
  };

  const handleRulerMouseMove = (e: React.MouseEvent) => {
    if (scrollRef.current) {
      const rect = scrollRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left + scrollRef.current.scrollLeft;
      const time = Math.max(0, Math.min(duration, x / pixelsPerSecond));
      setHoverRulerTime(time);
      setHoverRulerX(x);
    }
  };

  const handleRulerClick = (e: React.MouseEvent) => {
    if (scrollRef.current) {
      const rect = scrollRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left + scrollRef.current.scrollLeft;
      const time = Math.max(0, Math.min(mediaEnd, x / pixelsPerSecond));
      setCurrentTime(time);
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
    const dropStartTime = Math.max(0, x / pixelsPerSecond);

    const droppedTrack = project.tracks.find(t => t.id === trackId);
    const defaultVideoTrack = (droppedTrack && droppedTrack.type !== 'audio')
      ? droppedTrack
      : (project.tracks.find(t => t.type === 'video') || project.tracks[0]);
    const defaultAudioTrack = (droppedTrack && droppedTrack.type === 'audio')
      ? droppedTrack
      : (project.tracks.find(t => t.type === 'audio') || project.tracks[project.tracks.length - 1]);

    const buildDropClips = (list: typeof assetsToDrop) => {
      let currentVisualTime = dropStartTime;
      let currentAudioTime = dropStartTime;

      return list.map((asset) => {
        const clipDuration =
          asset.type === 'image' ? defaultImageDuration : (asset.duration || 5);
        const isAudio = asset.type === 'audio';
        const targetTrackId = allAssets
          ? (isAudio ? defaultAudioTrack.id : defaultVideoTrack.id)
          : trackId;
        const startTime = allAssets
          ? (isAudio ? currentAudioTime : currentVisualTime)
          : currentVisualTime;

        if (allAssets && isAudio) {
          currentAudioTime += clipDuration;
        } else {
          currentVisualTime += clipDuration;
        }

        const fitRect = getAspectFitRect(
          asset.width,
          asset.height,
          project.width,
          project.height
        );

        return {
          id: crypto.randomUUID(),
          assetId: asset.id,
          type: asset.type,
          startTime,
          duration: clipDuration,
          offset: 0,
          trackId: targetTrackId,
          zIndex: isAudio ? 0 : 1,
          x: fitRect.x,
          y: fitRect.y,
          width: fitRect.width,
          height: fitRect.height,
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
        } as VideoClip;
      });
    };

    const isAssetAlreadyInTimeline = (asset: (typeof assetsToDrop)[number]) =>
      project.clips.some((existing) => {
        if (existing.assetId === asset.id) return true;
        const existingAsset = assets.find((a) => a.id === existing.assetId);
        return (
          existingAsset &&
          existingAsset.type === asset.type &&
          existingAsset.name === asset.name
        );
      });

    const allDroppedClips = buildDropClips(assetsToDrop);
    const onlyNewDroppedClips = buildDropClips(
      assetsToDrop.filter((asset) => !isAssetAlreadyInTimeline(asset))
    );

    requestAddClips(allDroppedClips, onlyNewDroppedClips);
  };

  const zoomToFit = () => {
    if (!scrollRef.current) return;
    const availableWidth = scrollRef.current.clientWidth - 40;
    const projectEnd = project.clips.length > 0 
      ? Math.max(...project.clips.map(c => c.startTime + c.duration), 20)
      : project.duration;
    const idealZoom = Math.max(15, Math.min(300, availableWidth / projectEnd));
    setZoomLevel(Math.round(idealZoom));
  };

  const handleAddNewTrack = (type: MediaType) => {
    const existingCount = project.tracks.filter(t => t.type === type).length;
    const names: Record<MediaType, string> = {
      video: `Vídeo ${existingCount + 1}`,
      audio: `Áudio ${existingCount + 1}`,
      text: `Texto ${existingCount + 1}`,
      image: `Camada ${existingCount + 1}`,
      effect: `Efeito ${existingCount + 1}`,
      subtitle: `Legenda ${existingCount + 1}`,
    };
    
    addTrack({
      id: `${type}-${Date.now()}`,
      name: names[type] || `Trilha ${project.tracks.length + 1}`,
      type,
      order: project.tracks.length,
      locked: false,
      visible: true
    });
  };

  const handleInsertTextClip = (targetTrackId?: string) => {
    const textTrack =
      (targetTrackId && project.tracks.find(t => t.id === targetTrackId)) ||
      project.tracks.find(t => t.type === 'text') ||
      project.tracks[0];
    if (!textTrack) return;

    const trackClips = project.clips.filter(c => c.trackId === textTrack.id);
    const desiredDuration = 5;
    const playheadCollides = trackClips.some(
      c => currentTime < c.startTime + c.duration && currentTime + desiredDuration > c.startTime
    );
    const startTime =
      trackClips.length === 0
        ? currentTime
        : playheadCollides
          ? Math.max(...trackClips.map(c => c.startTime + c.duration))
          : currentTime;

    const newId = crypto.randomUUID();
    addClip({
      id: newId,
      assetId: 'text-asset',
      type: 'text',
      startTime,
      duration: desiredDuration,
      offset: 0,
      trackId: textTrack.id,
      zIndex: 10,
      x: project.width * 0.1,
      y: project.height * 0.4,
      width: project.width * 0.8,
      height: 120,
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
      text: 'Seu texto aqui',
      fontSize: 64,
      fontFamily: 'Plus Jakarta Sans',
      color: '#ffffff',
      textAlign: 'center',
      effects: []
    });

    setSelectedClip(newId);
    setCurrentTime(startTime);
    window.dispatchEvent(new CustomEvent('vtps-open-text-tab'));
  };

  const formatTooltipTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    const ms = Math.floor((sec % 1) * 100);
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
  };

  return (
    <div className="flex flex-col h-full bg-zinc-950 select-none">
      {/* Modern Studio Timeline Toolbar */}
      <div className="h-10 border-b border-zinc-800 flex items-center justify-between px-3 bg-zinc-900/95 backdrop-blur-sm z-30">
        <div className="flex items-center gap-1.5">
          {/* Select Tool */}
          <ToolbarButton icon={<MousePointer2 size={15} />} active title="Ferramenta Seleção (V)" />

          {/* Razor / Split Tool */}
          <ToolbarButton 
            icon={<Scissors size={15} />} 
            onClick={() => {
              if (selectedClipId) {
                splitClip(selectedClipId, currentTime);
              } else {
                const under = project.clips.find(c => currentTime > c.startTime && currentTime < c.startTime + c.duration);
                if (under) splitClip(under.id, currentTime);
              }
            }}
            title="Dividir Clipe no Cursor (C)"
          />

          {/* Duplicate Tool */}
          <ToolbarButton 
            icon={<Copy size={15} />} 
            onClick={() => selectedClipId && duplicateClip(selectedClipId)}
            disabled={!selectedClipId}
            title="Duplicar Clipe (Ctrl+D)"
          />

          {/* Delete Tool */}
          <ToolbarButton 
            icon={<Trash2 size={15} />} 
            onClick={() => selectedClipId && removeClip(selectedClipId)} 
            disabled={!selectedClipId}
            title="Excluir Clipe (Del)"
          />

          <div className="h-4 w-px bg-zinc-800 mx-1" />

          {/* Snapping / Magnet */}
          <ToolbarButton 
            icon={<Magnet size={15} />} 
            active={isSnappingEnabled}
            onClick={toggleSnapping}
            title={isSnappingEnabled ? "Alinhamento Magnético Ativo" : "Ativar Alinhamento Magnético"}
          />

          {/* Jump to clip start */}
          <ToolbarButton 
            icon={<Timer size={15} />} 
            onClick={() => {
              const selected = project.clips.find(c => c.id === selectedClipId);
              if (selected) setCurrentTime(selected.startTime);
            }} 
            disabled={!selectedClipId}
            title="Ir para o início do clipe selecionado"
          />

          <div className="h-4 w-px bg-zinc-800 mx-1" />

          {/* Quick Add Text Clip */}
          <button
            type="button"
            onClick={() => handleInsertTextClip()}
            className="flex items-center gap-1 px-2 py-1 rounded bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 hover:text-amber-200 border border-amber-500/35 text-xs font-bold transition-colors cursor-pointer"
            title="Inserir novo texto na linha do tempo"
          >
            <Type size={13} />
            <span>+ Texto</span>
          </button>

          {/* Quick Open Transitions Settings */}
          <button
            type="button"
            disabled={project.clips.length === 0}
            onClick={() => {
              const selected = project.clips.find(c => c.id === selectedClipId);
              const targetVisual =
                (selected && selected.type !== 'audio' ? selected : null) ||
                project.clips.find(
                  c => c.type !== 'audio' && currentTime >= c.startTime && currentTime <= c.startTime + c.duration
                ) ||
                project.clips.find(c => c.type !== 'audio');

              if (targetVisual) {
                setSelectedClip(targetVisual.id);
                setCurrentTime(targetVisual.startTime);
                window.dispatchEvent(new CustomEvent('vtps-open-transitions-tab'));
              } else {
                setSelectedClip(null);
                window.dispatchEvent(new CustomEvent('vtps-open-project-transitions'));
              }
            }}
            className="flex items-center gap-1 px-2 py-1 rounded bg-blue-500/15 hover:bg-blue-500/25 disabled:opacity-35 disabled:cursor-not-allowed text-blue-300 hover:text-blue-200 border border-blue-500/35 text-xs font-bold transition-colors cursor-pointer"
            title="Abrir configurações de Transição de Entrada e Saída"
          >
            <ArrowLeftRight size={13} />
            <span>Transições</span>
          </button>

          {/* Quick Open Audio Settings */}
          <button
            type="button"
            disabled={!project.clips.some(c => c.type === 'audio' || c.type === 'video')}
            onClick={() => {
              const selected = project.clips.find(c => c.id === selectedClipId);
              const targetAudio =
                (selected && (selected.type === 'audio' || selected.type === 'video') ? selected : null) ||
                project.clips.find(
                  c => c.type === 'audio' && currentTime >= c.startTime && currentTime <= c.startTime + c.duration
                ) ||
                project.clips.find(c => c.type === 'audio') ||
                project.clips.find(c => c.type === 'video');

              if (targetAudio) {
                setSelectedClip(targetAudio.id);
                setCurrentTime(targetAudio.startTime);
                window.dispatchEvent(new CustomEvent('vtps-open-audio-tab'));
              }
            }}
            className="flex items-center gap-1 px-2 py-1 rounded bg-emerald-500/15 hover:bg-emerald-500/25 disabled:opacity-35 disabled:cursor-not-allowed text-emerald-300 hover:text-emerald-200 border border-emerald-500/35 text-xs font-bold transition-colors cursor-pointer"
            title="Abrir ajustes de Áudio, Volume e Fade In/Out"
          >
            <Volume2 size={13} />
            <span>Áudio</span>
          </button>

          <div className="h-4 w-px bg-zinc-800 mx-1" />

          {/* Undo / Redo */}
          <ToolbarButton 
            icon={<Undo2 size={15} />} 
            onClick={undo}
            disabled={history.length === 0}
            title="Desfazer (Ctrl+Z)"
          />
          <ToolbarButton 
            icon={<Redo2 size={15} />} 
            onClick={redo}
            disabled={future.length === 0}
            title="Refazer (Ctrl+Y)"
          />
        </div>
        
        {/* Right side: Add Track & Zoom Controls */}
        <div className="flex items-center gap-3">
          {/* Add Track dropdown button */}
          <div className="flex items-center gap-1.5 border border-zinc-800 rounded-md px-2 py-1 bg-zinc-950/60 text-xs text-zinc-300">
            <span className="text-xs font-semibold text-zinc-400 uppercase">Trilha:</span>
            <button 
              onClick={() => handleAddNewTrack('video')} 
              className="hover:text-blue-400 font-bold px-1.5 text-xs text-blue-300 transition-colors"
              title="Adicionar Trilha de Vídeo"
            >
              +V
            </button>
            <span className="text-zinc-700">|</span>
            <button 
              onClick={() => handleAddNewTrack('audio')} 
              className="hover:text-emerald-400 font-bold px-1.5 text-xs text-emerald-300 transition-colors"
              title="Adicionar Trilha de Áudio"
            >
              +A
            </button>
            <span className="text-zinc-700">|</span>
            <button 
              onClick={() => handleAddNewTrack('text')} 
              className="hover:text-amber-400 font-bold px-1.5 text-xs text-amber-300 transition-colors"
              title="Adicionar Trilha de Texto"
            >
              +T
            </button>
          </div>

          <div className="h-4 w-px bg-zinc-800" />

          {/* Zoom controls */}
          <div className="flex items-center gap-2">
            <button 
              onClick={zoomToFit}
              className="p-1 hover:bg-zinc-800 rounded text-zinc-400 hover:text-white transition-colors text-xs font-medium"
              title="Ajustar Timeline ao Ecrã"
            >
              <Maximize2 size={14} />
            </button>
            <button 
              onClick={() => setZoomLevel((z: number) => Math.max(15, z - 20))} 
              className="p-1 hover:bg-zinc-800 rounded text-zinc-400 hover:text-white transition-colors" 
              title="Diminuir Zoom"
            >
              <ZoomOut size={15} />
            </button>
            <input 
              type="range" 
              min="15" 
              max="400" 
              value={zoomLevel} 
              onChange={(e) => setZoomLevel(parseInt(e.target.value))}
              className="w-24 h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
            />
            <button 
              onClick={() => setZoomLevel((z: number) => Math.min(400, z + 20))} 
              className="p-1 hover:bg-zinc-800 rounded text-zinc-400 hover:text-white transition-colors" 
              title="Aumentar Zoom"
            >
              <ZoomIn size={15} />
            </button>
            <div className="text-xs font-mono font-semibold text-zinc-300 w-12 text-right tabular-nums">{Math.round(zoomLevel)}%</div>
          </div>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Track Headers Panel */}
        <div className="w-60 flex flex-col bg-zinc-900 border-r border-zinc-800 z-20 shadow-lg shrink-0">
          <div className="h-8 shrink-0 border-b border-zinc-800 flex items-center justify-between px-3 text-xs text-zinc-300 font-bold uppercase tracking-wider bg-zinc-950/60">
            <span>Trilhas</span>
            <span className="font-mono text-zinc-400 font-medium">{project.tracks.length}</span>
          </div>

          <div
            ref={trackHeadersRef}
            onScroll={syncScrollFromHeaders}
            className="flex-1 overflow-y-auto timeline-scrollbar py-1"
          >
            {project.tracks.map((track) => (
              <TrackHeader
                key={track.id}
                track={track}
                onAddText={track.type === 'text' ? () => handleInsertTextClip(track.id) : undefined}
              />
            ))}
          </div>
        </div>

        {/* Timeline Tracks Area */}
        <div 
          ref={scrollRef}
          onScroll={syncScrollFromTimeline}
          className="flex-1 overflow-x-auto overflow-y-auto relative bg-zinc-950 timeline-scrollbar"
          onClick={handleTimelineClick}
          data-bg="true"
        >
          {/* Ruler */}
          <div 
            className="h-8 border-b border-zinc-800 bg-zinc-900/90 backdrop-blur-sm relative sticky top-0 z-20 cursor-pointer overflow-hidden" 
            style={{ width: totalWidth }}
            onMouseMove={handleRulerMouseMove}
            onMouseLeave={() => {
              setHoverRulerTime(null);
              setHoverRulerX(null);
            }}
            onClick={handleRulerClick}
          >
            {(() => {
              let step = 1;
              if (zoomLevel < 30) step = 10;
              else if (zoomLevel < 70) step = 5;
              else if (zoomLevel < 150) step = 2;
              else step = 1;

              const marks = [];
              for (let i = 0; i <= duration; i += step) {
                const minutes = Math.floor(i / 60);
                const seconds = Math.floor(i % 60);
                const timeStr = minutes > 0 ? `${minutes}:${seconds.toString().padStart(2, '0')}` : `${seconds}s`;
                
                marks.push(
                  <div 
                    key={i} 
                    className="absolute top-0 bottom-0 border-l border-zinc-800 flex items-end pb-1 px-1.5 pointer-events-none"
                    style={{ left: i * pixelsPerSecond }}
                  >
                    <span className="text-[11px] text-zinc-400 font-mono font-medium tabular-nums">{timeStr}</span>
                  </div>
                );
              }
              return marks;
            })()}

            {/* Hover Ruler Tooltip */}
            {hoverRulerTime !== null && hoverRulerX !== null && (
              <div 
                className="absolute top-1 -translate-x-1/2 bg-blue-600 text-white text-xs font-mono font-bold px-2 py-0.5 rounded shadow pointer-events-none z-30"
                style={{ left: hoverRulerX }}
              >
                {formatTooltipTime(hoverRulerTime)}
              </div>
            )}
          </div>


          {/* Track Rows Canvas */}
          <div className="relative py-1" style={{ width: totalWidth }} data-bg="true">
            {project.tracks.map((track) => (
              <div 
                key={track.id} 
                className={`h-14 border-b border-zinc-900/80 relative transition-colors ${
                  track.visible === false ? 'opacity-40' : ''
                }`}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => handleDrop(e, track.id)}
                data-bg="true"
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
            
            {/* Playhead Marker and Red Line */}
            <div 
              className="absolute top-0 bottom-0 w-px bg-rose-500 z-30 pointer-events-none transition-all duration-75"
              style={{ left: currentTime * pixelsPerSecond }}
            >
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3.5 h-3.5 bg-rose-500 rounded-sm rotate-45 shadow-lg flex items-center justify-center">
                <div className="w-1 h-1 bg-white rounded-full" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ToolbarButton({ 
  icon, 
  active, 
  onClick, 
  title, 
  disabled 
}: { 
  icon: React.ReactNode; 
  active?: boolean; 
  onClick?: () => void; 
  title?: string;
  disabled?: boolean;
}) {
  return (
    <button 
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`p-1.5 rounded transition-all text-xs ${
        active 
          ? 'bg-blue-600 text-white shadow-sm' 
          : disabled 
            ? 'opacity-30 cursor-not-allowed text-zinc-500' 
            : 'hover:bg-zinc-800 text-zinc-400 hover:text-white'
      }`}
    >
      {icon}
    </button>
  );
}

function TrackHeader({ track, onAddText }: { track: Track; onAddText?: () => void }) {
  const { updateTrack } = useVideoStore();

  const getTrackColorBadge = (type: MediaType) => {
    switch (type) {
      case 'video': return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case 'audio': return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
      case 'text': return 'bg-amber-500/20 text-amber-400 border-amber-500/30';
      default: return 'bg-zinc-800 text-zinc-400 border-zinc-700';
    }
  };

  return (
    <div className="h-14 border-b border-zinc-800/80 flex flex-col justify-center px-3.5 gap-1 bg-zinc-900/60 hover:bg-zinc-900 transition-colors">
      <div className="flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-2 min-w-0">
          <span className={`text-[11px] font-bold px-1.5 py-0.5 rounded uppercase border shrink-0 ${getTrackColorBadge(track.type)}`}>
            {track.type.slice(0, 3)}
          </span>
          <span className="text-sm font-semibold text-zinc-100 truncate">{track.name}</span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {onAddText && (
            <button
              type="button"
              onClick={onAddText}
              className="flex items-center gap-0.5 px-1.5 py-1 rounded bg-amber-500/20 hover:bg-amber-500/35 text-amber-300 hover:text-white border border-amber-500/40 text-[10px] font-bold transition-colors cursor-pointer"
              title="Escrever e inserir novo texto nesta trilha"
            >
              <Plus size={11} />
              <span>Texto</span>
            </button>
          )}

          {(track.type === 'video' || track.type === 'audio') && (
            <button
              onClick={() => updateTrack(track.id, { muted: !track.muted })}
              className={`p-1.5 rounded transition-colors ${track.muted ? 'text-rose-400 bg-rose-400/15' : 'text-zinc-400 hover:text-zinc-200'}`}
              title={track.muted ? "Ativar áudio da trilha" : "Silenciar trilha"}
            >
              {track.muted ? <VolumeX size={13} /> : <Volume2 size={13} />}
            </button>
          )}

          <button 
            onClick={() => updateTrack(track.id, { locked: !track.locked })}
            className={`p-1.5 rounded transition-colors ${track.locked ? 'text-amber-400 bg-amber-400/10' : 'text-zinc-400 hover:text-zinc-200'}`}
            title={track.locked ? "Desbloquear trilha" : "Bloquear trilha"}
          >
            {track.locked ? <Lock size={13} /> : <Unlock size={13} />}
          </button>

          <button 
            onClick={() => updateTrack(track.id, { visible: !track.visible })}
            className={`p-1.5 rounded transition-colors ${track.visible === false ? 'text-rose-400 bg-rose-400/10' : 'text-zinc-400 hover:text-zinc-200'}`}
            title={track.visible === false ? "Mostrar trilha" : "Ocultar trilha"}
          >
            {track.visible === false ? <EyeOff size={13} /> : <Eye size={13} />}
          </button>
        </div>
      </div>
    </div>
  );

}

function TimelineClip({ 
  clip, 
  pixelsPerSecond, 
  isSelected, 
  onClick 
}: { 
  clip: VideoClip; 
  pixelsPerSecond: number; 
  isSelected: boolean; 
  onClick: () => void;
}) {
  const {
    updateClip,
    setClipDurationRipple,
    commitHistorySnapshot,
    finalizeLeftTrimRipple,
    assets,
    project,
    setSelectedClip,
    setCurrentTime,
    isSnappingEnabled,
  } = useVideoStore();
  const asset = assets.find(a => a.id === clip.assetId);
  const [isDragging, setIsDragging] = useState(false);
  const [isEditingText, setIsEditingText] = useState(false);
  const inlineTextRef = useRef<HTMLInputElement>(null);
  const textEditSnapshotRef = useRef(project);
  const startDragX = useRef(0);
  const startClipTime = useRef(0);
  const hasMoved = useRef(false);

  const openInlineTextEditor = () => {
    if (clip.type !== 'text') return;
    textEditSnapshotRef.current = useVideoStore.getState().project;
    setSelectedClip(clip.id);
    setCurrentTime(clip.startTime);
    setIsEditingText(true);
    setTimeout(() => {
      inlineTextRef.current?.focus();
      inlineTextRef.current?.select();
    }, 20);
  };

  const finishInlineTextEdit = () => {
    setIsEditingText(false);
    commitHistorySnapshot(textEditSnapshotRef.current);
  };

  // Moving clip on timeline
  const handleMouseDown = (e: React.MouseEvent) => {
    e.stopPropagation();
    
    if (!isSelected) {
      onClick();
    }
    
    setIsDragging(true);
    hasMoved.current = false;
    startDragX.current = e.clientX;
    startClipTime.current = clip.startTime;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const deltaX = moveEvent.clientX - startDragX.current;
      if (Math.abs(deltaX) > 2) {
        hasMoved.current = true;
      }
      
      const deltaTime = deltaX / pixelsPerSecond;
      const startTimeRaw = startClipTime.current + deltaTime;
      
      let newStartTime = startTimeRaw;

      // Magnetic Snapping
      if (isSnappingEnabled) {
        const snapThreshold = 12 / pixelsPerSecond;
        const snapPoints = [0];
        project.clips.forEach(c => {
          if (c.id === clip.id) return;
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
      }

      newStartTime = Math.max(0, newStartTime);
      updateClip(clip.id, { startTime: newStartTime }, false);
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      // Final commit to undo history
      updateClip(clip.id, {}, true);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  // Trimming Left Edge (start time & offset) with automatic ripple gap closure on release
  const handleTrimLeft = (e: React.MouseEvent) => {
    e.stopPropagation();
    const startX = e.clientX;
    const initialStartTime = clip.startTime;
    const initialDuration = clip.duration;
    const initialOffset = clip.offset;
    const snapshotBeforeTrim = useVideoStore.getState().project;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const deltaSec = (moveEvent.clientX - startX) / pixelsPerSecond;
      const maxDelta = initialDuration - 0.2; // Keep at least 0.2s
      const clampedDelta = Math.min(maxDelta, deltaSec);
      
      const newStartTime = Math.max(0, initialStartTime + clampedDelta);
      const newDuration = Math.max(0.2, initialDuration - (newStartTime - initialStartTime));
      const newOffset = Math.max(0, initialOffset + (newStartTime - initialStartTime) * clip.speed);

      updateClip(clip.id, {
        startTime: newStartTime,
        duration: newDuration,
        offset: newOffset
      }, false);
    };

    const handleMouseUp = () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      finalizeLeftTrimRipple(clip.id, initialStartTime, snapshotBeforeTrim);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  // Trimming Right Edge (duration) with live ripple adjustment of subsequent clips
  const handleTrimRight = (e: React.MouseEvent) => {
    e.stopPropagation();
    const startX = e.clientX;
    const initialDuration = clip.duration;
    const snapshotBeforeTrim = useVideoStore.getState().project;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const deltaSec = (moveEvent.clientX - startX) / pixelsPerSecond;
      const newDuration = Math.max(0.2, initialDuration + deltaSec);

      setClipDurationRipple(clip.id, newDuration, false);
    };

    const handleMouseUp = () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      commitHistorySnapshot(snapshotBeforeTrim);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!hasMoved.current) {
      setSelectedClip(clip.id);
      setCurrentTime(clip.startTime);
    }
  };

  const getClipTypeStyle = () => {
    if (isSelected) {
      return 'border-blue-400 bg-blue-600/30 ring-2 ring-blue-500/80 shadow-md z-10 text-white';
    }
    switch (clip.type) {
      case 'video':
        return 'border-blue-900/60 bg-blue-950/70 hover:border-blue-700/80 text-blue-200';
      case 'audio':
        return 'border-emerald-900/60 bg-emerald-950/70 hover:border-emerald-700/80 text-emerald-200';
      case 'text':
        return 'border-amber-900/60 bg-amber-950/70 hover:border-amber-700/80 text-amber-200';
      default:
        return 'border-zinc-700 bg-zinc-800 hover:border-zinc-600 text-zinc-300';
    }
  };

  const clipWidth = Math.max(12, clip.duration * pixelsPerSecond);
  const hasAudioControls = clip.type === 'video' || clip.type === 'audio';
  const isClipMuted = Boolean(clip.muted) || clip.volume === 0;
  const volumePercent = Math.round(clip.volume * 100);

  const hasTransIn = Boolean(clip.transitionIn && clip.transitionIn.type !== 'none');
  const hasTransOut = Boolean(clip.transitionOut && clip.transitionOut.type !== 'none');

  return (
    <div 
      onMouseDown={handleMouseDown}
      onClick={handleClick}
      onDoubleClick={(e) => {
        if (clip.type === 'text') {
          e.stopPropagation();
          openInlineTextEditor();
        }
      }}
      className={`absolute top-1.5 h-11 rounded-md border flex flex-col overflow-hidden transition-all duration-75 cursor-grab active:cursor-grabbing ${getClipTypeStyle()} ${
        isDragging ? 'opacity-85 scale-[0.98]' : ''
      }`}
      style={{ 
        left: clip.startTime * pixelsPerSecond, 
        width: clipWidth 
      }}
    >
      <div
        className={`flex-1 flex items-center gap-1.5 overflow-hidden relative ${
          hasTransIn ? 'pl-6' : isSelected ? 'pl-3' : 'pl-2.5'
        } ${hasTransOut ? 'pr-6' : isSelected ? 'pr-3' : 'pr-2.5'}`}
      >
        {clip.type === 'video' ? (
          <Scissors size={12} className="shrink-0 text-blue-400" />
        ) : clip.type === 'audio' ? (
          <Volume2 size={12} className="shrink-0 text-emerald-400" />
        ) : clip.type === 'text' ? (
          <span className="text-xs font-bold text-amber-400 shrink-0">T</span>
        ) : (
          <ImageIcon size={12} className="shrink-0 text-zinc-400" />
        )}

        {clip.type === 'text' && isEditingText ? (
          <input
            ref={inlineTextRef}
            type="text"
            value={clip.text || ''}
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
            onChange={(e) => updateClip(clip.id, { text: e.target.value }, false)}
            onBlur={finishInlineTextEdit}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === 'Enter' || e.key === 'Escape') {
                finishInlineTextEdit();
              }
            }}
            placeholder="Digite o texto..."
            className="flex-1 min-w-[60px] bg-zinc-950 text-white text-xs font-semibold px-1.5 py-0.5 rounded border border-amber-400 outline-none z-20"
          />
        ) : (
          <span className="text-xs font-semibold truncate text-zinc-100 min-w-0 flex-1">
            {clip.type === 'text' ? (clip.text || 'Texto') : (asset?.name || 'Clipe')}
          </span>
        )}

        {/* Inline Edit Button for Text Clips */}
        {clip.type === 'text' && !isEditingText && clipWidth >= 70 && (
          <button
            type="button"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              openInlineTextEditor();
              window.dispatchEvent(new CustomEvent('vtps-open-text-tab'));
            }}
            className="flex items-center gap-1 shrink-0 bg-zinc-950/80 hover:bg-amber-500/25 border border-amber-500/40 text-amber-200 hover:text-white rounded px-1.5 py-0.5 z-10 text-[10px] font-bold cursor-pointer transition-colors"
            title="Clique para escrever ou editar o texto"
          >
            <Pencil size={10} />
            {clipWidth >= 120 && <span>Editar</span>}
          </button>
        )}

        {/* Inline Video/Audio Volume & Mute Control */}
        {hasAudioControls && clipWidth >= 52 && (
          <div
            className="flex items-center gap-1 shrink-0 bg-zinc-950/75 border border-zinc-700/70 rounded px-1.5 py-0.5 z-10"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (clip.muted && clip.volume === 0) {
                  updateClip(clip.id, { muted: false, volume: 1 });
                } else {
                  updateClip(clip.id, { muted: !clip.muted });
                }
              }}
              className={`p-0.5 rounded transition-colors cursor-pointer ${
                isClipMuted ? 'text-rose-400 hover:text-rose-300' : 'text-zinc-300 hover:text-white'
              }`}
              title={isClipMuted ? 'Ativar áudio do clipe' : 'Silenciar áudio do clipe'}
            >
              {isClipMuted ? <VolumeX size={11} /> : <Volume2 size={11} />}
            </button>

            {clipWidth >= 195 && (
              <input
                type="range"
                min={0}
                max={2}
                step={0.05}
                value={clip.muted ? 0 : clip.volume}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  updateClip(clip.id, { volume: val, muted: val === 0 }, false);
                }}
                onMouseUp={() => updateClip(clip.id, {}, true)}
                onTouchEnd={() => updateClip(clip.id, {}, true)}
                className="w-12 h-1 accent-blue-400 cursor-pointer"
                title={`Volume do áudio: ${isClipMuted ? 'Mudo' : `${volumePercent}%`}`}
              />
            )}

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setSelectedClip(clip.id);
                setCurrentTime(clip.startTime);
                window.dispatchEvent(new CustomEvent('vtps-open-audio-tab'));
              }}
              className={`text-[10px] font-mono font-bold tabular-nums leading-none cursor-pointer ${
                isClipMuted ? 'text-rose-300' : volumePercent > 100 ? 'text-amber-300' : 'text-zinc-200 hover:text-emerald-300'
              }`}
              title="Abrir ajustes detalhados de áudio (Volume, Fade In/Out, Velocidade)"
            >
              {clipWidth >= 82 ? (isClipMuted ? 'Mudo' : `${volumePercent}%`) : 'Áudio'}
            </button>
          </div>
        )}

        {/* Inline Transitions Quick Button (for visual clips) */}
        {clip.type !== 'audio' && clipWidth >= (clip.type === 'text' ? 115 : 72) && (
          <button
            type="button"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              setSelectedClip(clip.id);
              setCurrentTime(clip.startTime);
              window.dispatchEvent(new CustomEvent('vtps-open-transitions-tab'));
            }}
            className={`flex items-center gap-1 shrink-0 rounded px-1.5 py-0.5 z-10 text-[10px] font-bold cursor-pointer transition-colors border ${
              hasTransIn || hasTransOut
                ? 'bg-blue-600/35 hover:bg-blue-600/50 border-blue-400/60 text-blue-100'
                : 'bg-zinc-950/75 hover:bg-blue-600/30 border-zinc-700/70 hover:border-blue-500/50 text-zinc-300 hover:text-blue-200'
            }`}
            title="Configurar transição de entrada e saída deste clipe"
          >
            <ArrowLeftRight size={10} />
            {clipWidth >= 145 && <span>Trans.</span>}
          </button>
        )}

        {/* Inline Image Duration Pill */}
        {clip.type === 'image' && clipWidth >= 105 && (
          <div
            className="flex items-center gap-1 shrink-0 bg-zinc-950/75 border border-zinc-700/70 rounded px-1.5 py-0.5 z-10 text-[10px] font-mono font-bold tabular-nums text-zinc-200"
            title={`Duração da imagem: ${Number(clip.duration.toFixed(1))}s (clique para ajustar no painel direito)`}
          >
            <Timer size={10} className="text-blue-400" />
            <span>{Number(clip.duration.toFixed(1))}s</span>
          </div>
        )}
        
        {/* Transition Out indicator (clickable) */}
        {clip.transitionOut && clip.transitionOut.type !== 'none' && (
          <button
            type="button"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              setSelectedClip(clip.id);
              setCurrentTime(clip.startTime);
              window.dispatchEvent(new CustomEvent('vtps-open-transitions-tab'));
            }}
            className="absolute right-0 top-0 bottom-0 w-6 bg-gradient-to-l from-blue-600/60 hover:from-blue-500/80 to-transparent flex items-center justify-end pr-1 pointer-events-auto cursor-pointer z-10 transition-colors"
            title={`Editar transição de saída (${clip.transitionOut.type})`}
          >
            <ArrowLeftRight size={10} className="text-blue-100" />
          </button>
        )}

        {/* Transition In indicator (clickable) */}
        {clip.transitionIn && clip.transitionIn.type !== 'none' && (
          <button
            type="button"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              setSelectedClip(clip.id);
              setCurrentTime(clip.startTime);
              window.dispatchEvent(new CustomEvent('vtps-open-transitions-tab'));
            }}
            className="absolute left-0 top-0 bottom-0 w-6 bg-gradient-to-r from-blue-600/60 hover:from-blue-500/80 to-transparent flex items-center justify-start pl-1 pointer-events-auto cursor-pointer z-10 transition-colors"
            title={`Editar transição de entrada (${clip.transitionIn.type})`}
          >
            <ArrowLeftRight size={10} className="text-blue-100" />
          </button>
        )}
      </div>
      
      {/* Waveform indicator for audio tracks */}
      {clip.type === 'audio' && (
        <div className="h-3 flex items-end gap-0.5 px-1 pb-0.5 overflow-hidden opacity-60">
          {Array.from({ length: 24 }).map((_, i) => (
            <div 
              key={i} 
              className="bg-emerald-400/60 w-1 rounded-t-sm" 
              style={{ height: `${(i * 11 + 17) % 95 + 10}%` }} 
            />
          ))}
        </div>
      )}
      
      {/* Interactive Resizing & Trimming Handles */}
      {isSelected && (
        <>
          <div 
            onMouseDown={handleTrimLeft}
            className="absolute top-0 left-0 bottom-0 w-2.5 cursor-ew-resize hover:bg-blue-400 bg-blue-500/40 rounded-l transition-colors z-20"
            title="Arrastar para recortar início"
          />
          <div 
            onMouseDown={handleTrimRight}
            className="absolute top-0 right-0 bottom-0 w-2.5 cursor-ew-resize hover:bg-blue-400 bg-blue-500/40 rounded-r transition-colors z-20"
            title="Arrastar para recortar fim"
          />
        </>
      )}
    </div>
  );
}
