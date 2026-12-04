'use client';

import React, { useRef, useState } from 'react';
import { 
  Plus, 
  Video, 
  Image as ImageIcon, 
  Music, 
  Type,
  Upload, 
  Trash2, 
  GripVertical,
  Sparkles,
  Search,
  LayoutGrid,
  List,
  Layers,
  ArrowRight,
  Film,
  Play,
  Check
} from 'lucide-react';
import { useVideoStore } from '@/store/useVideoStore';
import { MediaAsset, getAspectFitRect } from '@/types/video';
import { 
  generateSyntheticAudio, 
  generateSyntheticVideo, 
  generateSampleGraphic 
} from '@/utils/sampleMedia';

type FilterTab = 'all' | 'video' | 'audio' | 'image';
type ViewMode = 'grid' | 'list';

/**
 * Extracts a representative frame thumbnail from an HTML5 video blob/URL
 */
const extractVideoThumbnail = (url: string): Promise<string> => {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    video.crossOrigin = 'anonymous';
    video.src = url;
    video.muted = true;
    video.playsInline = true;

    let resolved = false;
    const capture = () => {
      if (resolved) return;
      try {
        const canvas = document.createElement('canvas');
        canvas.width = Math.min(video.videoWidth || 320, 480);
        canvas.height = Math.min(video.videoHeight || 180, 270);
        const ctx = canvas.getContext('2d');
        if (ctx && canvas.width > 0 && canvas.height > 0) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
          resolved = true;
          resolve(dataUrl);
          return;
        }
      } catch (err) {
        console.warn('Canvas capture error:', err);
      }
      resolved = true;
      resolve('');
    };

    video.onseeked = () => capture();
    video.onloadeddata = () => {
      const target = Number.isFinite(video.duration) && video.duration > 0
        ? Math.min(0.5, video.duration * 0.2)
        : 0.2;
      video.currentTime = target;
    };
    video.onerror = () => {
      if (!resolved) {
        resolved = true;
        resolve('');
      }
    };

    // Safe timeout fallback
    setTimeout(() => {
      if (!resolved) {
        capture();
      }
    }, 1200);
  });
};

export function MediaLibrary() {
  const { assets, addAsset, removeAsset, project, addClip, requestAddClips, insertAllAssets, defaultImageDuration, setSelectedClip, setCurrentTime } = useVideoStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [justInsertedAll, setJustInsertedAll] = useState(false);

  const handleFileUpload = async (files: FileList | File[]) => {
    if (!files || files.length === 0) return;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const id = crypto.randomUUID();
      const url = URL.createObjectURL(file);
      
      let type: MediaAsset['type'] = 'video';
      if (file.type.startsWith('image/')) type = 'image';
      else if (file.type.startsWith('audio/')) type = 'audio';

      let duration = 5;
      let width = 1920;
      let height = 1080;
      let thumbnailUrl = '';
      
      if (type === 'image') {
        const dimensions = await new Promise<{ width: number; height: number }>((resolve) => {
          const img = new window.Image();
          img.onload = () => resolve({
            width: img.naturalWidth || img.width || 1920,
            height: img.naturalHeight || img.height || 1080
          });
          img.onerror = () => resolve({ width: 1920, height: 1080 });
          img.src = url;
        });
        duration = defaultImageDuration;
        width = dimensions.width;
        height = dimensions.height;
        thumbnailUrl = url;
      } else if (type === 'video') {
        const dimensions = await new Promise<{ duration: number; width: number; height: number }>((resolve) => {
          const media = document.createElement('video');
          media.onloadedmetadata = () => resolve({ 
            duration: Number.isFinite(media.duration) && media.duration > 0 ? media.duration : 5, 
            width: media.videoWidth || 1920, 
            height: media.videoHeight || 1080 
          });
          media.onerror = () => resolve({ duration: 5, width: 1920, height: 1080 });
          media.src = url;
        });
        duration = dimensions.duration;
        width = dimensions.width;
        height = dimensions.height;
        thumbnailUrl = await extractVideoThumbnail(url);
      } else if (type === 'audio') {
        const dimensions = await new Promise<{ duration: number }>((resolve) => {
          const media = document.createElement('audio');
          media.onloadedmetadata = () => resolve({ 
            duration: Number.isFinite(media.duration) && media.duration > 0 ? media.duration : 5 
          });
          media.onerror = () => resolve({ duration: 5 });
          media.src = url;
        });
        duration = dimensions.duration;
      }

      const asset: MediaAsset = {
        id,
        name: file.name,
        type,
        url,
        thumbnailUrl: thumbnailUrl || undefined,
        file,
        duration,
        width,
        height
      };

      addAsset(asset);
    }
  };

  // 1-Click Demo Media Generator
  const handleLoadSample = async (preset: 'neon' | 'sunset' | 'synthwave' | 'impact' | 'title') => {
    setIsGenerating(true);
    try {
      if (preset === 'neon' || preset === 'sunset') {
        const blob = await generateSyntheticVideo(preset === 'neon' ? 'neon' : 'sunset');
        const ext = blob.type.includes('mp4') ? 'mp4' : 'webm';
        const url = URL.createObjectURL(blob);
        const thumb = await extractVideoThumbnail(url);
        addAsset({
          id: crypto.randomUUID(),
          name: preset === 'neon' ? `Cena_Neon_Horizon.${ext}` : `Cena_Sunset_Scene.${ext}`,
          type: 'video',
          url,
          thumbnailUrl: thumb || undefined,
          duration: 4,
          width: 640,
          height: 360,
        });
      } else if (preset === 'synthwave' || preset === 'impact') {
        const blob = await generateSyntheticAudio(preset);
        const url = URL.createObjectURL(blob);
        addAsset({
          id: crypto.randomUUID(),
          name: preset === 'synthwave' ? 'Trilha_Synthwave.wav' : 'Efeito_Impacto.wav',
          type: 'audio',
          url,
          duration: preset === 'synthwave' ? 6 : 2.5,
        });
      } else if (preset === 'title') {
        const textTrack = project.tracks.find(t => t.type === 'text') || project.tracks[0];
        const trackClips = project.clips.filter(c => c.trackId === textTrack.id);
        const startTime = trackClips.length > 0
          ? Math.max(...trackClips.map(c => c.startTime + c.duration))
          : 0;
        const newId = crypto.randomUUID();
        addClip({
          id: newId,
          assetId: 'text-asset',
          type: 'text',
          startTime,
          duration: 5,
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
          fadeIn: 0.5,
          fadeOut: 0.5,
          fadeInDuration: 0.5,
          fadeOutDuration: 0.5,
          transitionIn: { type: 'crossfade', duration: 0.6 },
          transitionOut: { type: 'crossfade', duration: 0.6 },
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
      }
    } catch (e) {
      console.error('Error generating sample:', e);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleLoadDemoPackage = async () => {
    setIsGenerating(true);
    try {
      await handleLoadSample('neon');
      await handleLoadSample('synthwave');
      const dataUrl = generateSampleGraphic('ESTÚDIO CRIATIVO', 'Edição em Tempo Real', '#1e1b4b', '#0f172a');
      addAsset({
        id: crypto.randomUUID(),
        name: 'Capa_Criativa.jpg',
        type: 'image',
        url: dataUrl,
        thumbnailUrl: dataUrl,
        duration: defaultImageDuration,
        width: 1920,
        height: 1080
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleAddSingleToTimeline = (asset: MediaAsset) => {
    const isAudio = asset.type === 'audio';
    const track = isAudio 
      ? (project.tracks.find(t => t.type === 'audio') || project.tracks[project.tracks.length - 1])
      : (project.tracks.find(t => t.type === 'video') || project.tracks[0]);
    
    // Find current track end
    const trackClips = project.clips.filter(c => c.trackId === track.id);
    const startTime = trackClips.length > 0 
      ? Math.max(...trackClips.map(c => c.startTime + c.duration))
      : 0;

    const fitRect = getAspectFitRect(
      asset.width,
      asset.height,
      project.width,
      project.height
    );

    const clipDuration =
      asset.type === 'image' ? defaultImageDuration : (asset.duration || 5);

    requestAddClips([
      {
        id: crypto.randomUUID(),
        assetId: asset.id,
        type: asset.type,
        startTime,
        duration: clipDuration,
        offset: 0,
        trackId: track.id,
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
      }
    ]);
  };

  const handleInsertAllClick = () => {
    const insertedImmediately = insertAllAssets();
    if (insertedImmediately) {
      setJustInsertedAll(true);
      setTimeout(() => setJustInsertedAll(false), 2000);
    }
  };

  const filteredAssets = assets.filter(asset => {
    if (activeTab !== 'all' && asset.type !== activeTab) return false;
    if (searchQuery && !asset.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  const formatDuration = (sec?: number) => {
    if (!sec) return '00:05';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div 
      className={`flex flex-col h-full bg-zinc-900 border-r border-zinc-800 transition-colors ${
        isDragOver ? 'bg-zinc-800/80 ring-2 ring-blue-500/50' : ''
      }`}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragOver(false);
        if (e.dataTransfer.files) {
          handleFileUpload(e.dataTransfer.files);
        }
      }}
    >
      {/* Top Header */}
      <div className="p-3.5 border-b border-zinc-800 flex items-center justify-between bg-zinc-950/60 shrink-0">
        <div className="flex items-center gap-2">
          <Film size={18} className="text-blue-500" />
          <h2 className="text-sm font-bold text-white tracking-wide uppercase">Mídia</h2>
          <span className="text-xs text-zinc-400 font-mono font-bold bg-zinc-800/80 px-1.5 py-0.5 rounded-full border border-zinc-700/60">
            {assets.length}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* View Mode Toggle */}
          <div className="flex items-center bg-zinc-800/90 rounded-md p-0.5 border border-zinc-700/60">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1 rounded text-xs transition-colors ${
                viewMode === 'grid' ? 'bg-zinc-700 text-white' : 'text-zinc-400 hover:text-zinc-200'
              }`}
              title="Modo Grade"
            >
              <LayoutGrid size={14} />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-1 rounded text-xs transition-colors ${
                viewMode === 'list' ? 'bg-zinc-700 text-white' : 'text-zinc-400 hover:text-zinc-200'
              }`}
              title="Modo Lista"
            >
              <List size={14} />
            </button>
          </div>

          {/* Import Button */}
          <button 
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-500 text-white px-3 py-1.5 rounded-md text-xs font-bold transition-all shadow-sm shadow-blue-600/20 active:scale-95 cursor-pointer"
            title="Importar arquivos de mídia do computador"
          >
            <Plus size={15} />
            <span>Importar</span>
          </button>
        </div>

        <input 
          type="file" 
          ref={fileInputRef} 
          className="hidden" 
          multiple 
          accept="video/*,image/*,audio/*"
          onChange={(e) => e.target.files && handleFileUpload(e.target.files)}
        />
      </div>

      {/* Prominent "Inserir Todos / Arrastar Todos" Action Bar when files exist */}
      {assets.length > 0 && (
        <div className="px-3 py-2 bg-blue-950/30 border-b border-blue-900/40 flex items-center justify-between gap-2 shrink-0">
          <button
            onClick={handleInsertAllClick}
            className="flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-md shadow-sm transition-all"
            title="Adicionar todos os arquivos da biblioteca sequencialmente na linha do tempo"
          >
            {justInsertedAll ? (
              <>
                <Check size={14} className="text-emerald-300" />
                <span>Inseridos!</span>
              </>
            ) : (
              <>
                <Layers size={14} />
                <span>Inserir Todos na Linha</span>
              </>
            )}
          </button>

          <button
            draggable
            onDragStart={(e) => {
              e.dataTransfer.setData('allAssets', 'true');
            }}
            className="flex items-center gap-1 py-1.5 px-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 hover:text-white rounded-md text-xs font-bold border border-zinc-700 cursor-grab active:cursor-grabbing transition-colors shrink-0"
            title="Clique e arraste este botão para posicionar todos os clipes de uma só vez na linha do tempo"
          >
            <GripVertical size={13} className="text-zinc-400" />
            <span>Arrastar Todos</span>
          </button>
        </div>
      )}

      {/* Search & Tabs */}
      <div className="p-3 space-y-2.5 border-b border-zinc-800/80 bg-zinc-950/40 shrink-0">
        <div className="relative">
          <Search size={15} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input 
            type="text"
            placeholder="Buscar arquivos de mídia..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-zinc-900 border border-zinc-800 rounded-md pl-8 pr-2.5 py-1.5 text-sm text-zinc-100 placeholder-zinc-400 focus:outline-none focus:border-blue-500 transition-colors"
          />
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-1 text-xs font-semibold text-zinc-400 overflow-x-auto pb-0.5">
          {[
            { id: 'all', label: 'Todos' },
            { id: 'video', label: 'Vídeo' },
            { id: 'audio', label: 'Áudio' },
            { id: 'image', label: 'Fotos' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as FilterTab)}
              className={`px-3 py-1 rounded-md transition-colors whitespace-nowrap text-xs ${
                activeTab === tab.id
                  ? 'bg-zinc-800 text-white font-bold shadow-sm border border-zinc-700/60'
                  : 'hover:text-zinc-200 hover:bg-zinc-800/50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Quick Add Demo & Text Tools */}
      <div className="px-3.5 py-2 bg-zinc-900/60 border-b border-zinc-800/60 flex items-center justify-between shrink-0">
        <button
          onClick={() => handleLoadSample('title')}
          className="flex items-center gap-1.5 px-2.5 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 hover:text-white rounded-md text-xs font-semibold border border-zinc-700/60 transition-colors"
          title="Adicionar texto / título na linha do tempo"
        >
          <Type size={14} className="text-amber-400" />
          <span>+ Texto</span>
        </button>

        <button
          onClick={handleLoadDemoPackage}
          disabled={isGenerating}
          className="flex items-center gap-1.5 px-2.5 py-1.5 bg-indigo-600/25 hover:bg-indigo-600/35 text-indigo-300 hover:text-indigo-100 rounded-md text-xs font-semibold border border-indigo-500/35 transition-colors disabled:opacity-50"
          title="Carregar pacote de demonstração com vídeo e áudio"
        >
          <Sparkles size={14} className="text-indigo-400" />
          <span>{isGenerating ? 'Criando...' : 'Exemplos Demo'}</span>
        </button>
      </div>

      {/* Asset Content: Grid or List */}
      <div className="flex-1 overflow-y-auto p-3">
        {filteredAssets.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-56 text-zinc-500 gap-3 text-center px-4">
            <div className="w-12 h-12 rounded-full bg-zinc-800/80 flex items-center justify-center text-zinc-400">
              <Upload size={22} strokeWidth={1.5} />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-zinc-200">Biblioteca vazia</p>
              <p className="text-xs text-zinc-400">Arraste seus vídeos, músicas ou imagens para cá, ou teste os Exemplos Demo.</p>
            </div>
            <div className="flex gap-2.5 pt-1.5">
              <button
                onClick={() => handleLoadSample('neon')}
                disabled={isGenerating}
                className="text-xs font-semibold text-blue-400 hover:text-blue-300 underline"
              >
                + Vídeo Neon
              </button>
              <span className="text-zinc-600">·</span>
              <button
                onClick={() => handleLoadSample('synthwave')}
                disabled={isGenerating}
                className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 underline"
              >
                + Trilha Sonora
              </button>
            </div>
          </div>
        ) : viewMode === 'grid' ? (
          /* Grid View with dedicated title container and rich thumbnails */
          <div className="grid grid-cols-2 gap-3">
            {filteredAssets.map((asset) => (
              <div 
                key={asset.id}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData('assetId', asset.id);
                }}
                className="group relative bg-zinc-950 rounded-lg overflow-hidden border border-zinc-800 hover:border-blue-500/80 transition-all cursor-grab active:cursor-grabbing shadow-sm flex flex-col"
              >
                {/* 16:9 Thumbnail Area */}
                <div className="relative aspect-video w-full bg-zinc-900 overflow-hidden flex items-center justify-center">
                  {asset.thumbnailUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img 
                      src={asset.thumbnailUrl} 
                      alt={asset.name} 
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" 
                      referrerPolicy="no-referrer"
                    />
                  ) : asset.type === 'video' ? (
                    <div className="w-full h-full bg-gradient-to-br from-zinc-900 to-zinc-950 flex flex-col items-center justify-center">
                      <Video size={24} className="text-blue-400 mb-1" />
                      <span className="text-[10px] text-zinc-400 font-mono">
                        {asset.width && asset.height ? `${asset.width}x${asset.height}` : 'Vídeo'}
                      </span>
                    </div>
                  ) : asset.type === 'image' ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img 
                      src={asset.url} 
                      alt={asset.name} 
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" 
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-emerald-950/40 to-zinc-950 flex flex-col items-center justify-center">
                      <Music size={24} className="text-emerald-400 mb-1" />
                      <span className="text-[10px] text-emerald-300/80 font-mono">Áudio Wave</span>
                    </div>
                  )}

                  {/* Type Badge (Top-Left) */}
                  <div className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-black/80 text-[10px] font-bold tracking-wider text-zinc-200 uppercase border border-white/10 shadow-sm pointer-events-none">
                    {asset.type === 'video' ? 'VÍD' : asset.type === 'audio' ? 'ÁUD' : 'IMG'}
                  </div>

                  {/* Duration Badge (Bottom-Right) */}
                  <div className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/85 text-[11px] font-mono font-bold tabular-nums text-white border border-white/10 shadow-sm pointer-events-none">
                    {formatDuration(asset.duration)}
                  </div>

                  {/* Quick Action Overlay on Hover */}
                  <div className="absolute inset-0 bg-zinc-950/80 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-between p-2">
                    <div className="flex justify-end">
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          removeAsset(asset.id);
                        }}
                        className="p-1 bg-black/60 hover:bg-red-500/30 text-zinc-300 hover:text-red-400 rounded transition-colors"
                        title="Remover arquivo"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>

                    <button
                      onClick={() => handleAddSingleToTimeline(asset)}
                      className="w-full py-1 bg-blue-600 hover:bg-blue-500 text-white rounded text-xs font-bold transition-colors flex items-center justify-center gap-1 shadow"
                      title="Adicionar à linha do tempo"
                    >
                      <Plus size={13} />
                      <span>Inserir</span>
                    </button>
                  </div>
                </div>

                {/* Dedicated Title Container (Legible, No Overlap!) */}
                <div className="p-2 bg-zinc-950 border-t border-zinc-800/80 flex flex-col gap-0.5">
                  <p 
                    className="text-xs font-semibold text-zinc-200 group-hover:text-white truncate"
                    title={asset.name}
                  >
                    {asset.name}
                  </p>
                  <div className="flex items-center justify-between text-[11px] text-zinc-400 font-mono">
                    <span>{asset.type === 'video' ? `${asset.width}p` : asset.type === 'audio' ? 'Áudio' : 'Foto'}</span>
                    <span>{formatDuration(asset.duration)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          /* List View for Maximum Desktop Legibility */
          <div className="space-y-1.5">
            {filteredAssets.map((asset) => (
              <div
                key={asset.id}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData('assetId', asset.id);
                }}
                className="group flex items-center gap-2.5 p-2 bg-zinc-950/70 hover:bg-zinc-800/60 rounded-lg border border-zinc-800/80 hover:border-blue-500/60 transition-all cursor-grab active:cursor-grabbing shadow-sm"
              >
                {/* Micro Thumbnail */}
                <div className="w-14 h-9 rounded bg-zinc-900 overflow-hidden relative shrink-0 flex items-center justify-center">
                  {asset.thumbnailUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img 
                      src={asset.thumbnailUrl} 
                      alt={asset.name} 
                      className="w-full h-full object-cover" 
                      referrerPolicy="no-referrer"
                    />
                  ) : asset.type === 'video' ? (
                    <Video size={16} className="text-blue-400" />
                  ) : asset.type === 'image' ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img 
                      src={asset.url} 
                      alt={asset.name} 
                      className="w-full h-full object-cover" 
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <Music size={16} className="text-emerald-400" />
                  )}
                </div>

                {/* Details */}
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-zinc-200 group-hover:text-white truncate" title={asset.name}>
                    {asset.name}
                  </p>
                  <div className="flex items-center gap-2 text-[11px] text-zinc-400 font-mono mt-0.5">
                    <span className="uppercase text-blue-400 font-bold">{asset.type}</span>
                    <span>•</span>
                    <span>{formatDuration(asset.duration)}</span>
                    {asset.width && asset.height && (
                      <>
                        <span>•</span>
                        <span>{asset.width}x{asset.height}</span>
                      </>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => handleAddSingleToTimeline(asset)}
                    className="p-1.5 bg-blue-600/20 hover:bg-blue-600 text-blue-300 hover:text-white rounded transition-colors"
                    title="Adicionar à linha do tempo"
                  >
                    <Plus size={13} />
                  </button>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      removeAsset(asset.id);
                    }}
                    className="p-1.5 hover:bg-red-500/20 text-zinc-400 hover:text-red-400 rounded transition-colors"
                    title="Remover da biblioteca"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
