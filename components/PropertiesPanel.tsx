'use client';

import React from 'react';
import { 
  Type, 
  Volume2, 
  Move, 
  RotateCw, 
  Maximize, 
  Layers,
  Palette,
  Timer
} from 'lucide-react';
import { useVideoStore } from '@/store/useVideoStore';

export function PropertiesPanel() {
  const { project, selectedClipId, updateClip, setCurrentTime } = useVideoStore();
  const selectedClip = project.clips.find(c => c.id === selectedClipId);

  if (!selectedClip) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-zinc-500 p-8 text-center">
        <Layers size={48} strokeWidth={1} className="mb-4" />
        <p className="text-sm">Selecione um clip na timeline para editar suas propriedades.</p>
      </div>
    );
  }

  const handleUpdate = (updates: any) => {
    if (selectedClipId) updateClip(selectedClipId, updates);
  };

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      <div className="p-4 border-b border-zinc-800 bg-zinc-900 sticky top-0 z-10 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-white flex items-center gap-2">
          Propriedades: <span className="text-zinc-400 font-normal truncate">{selectedClip.type}</span>
        </h2>
        <button 
          onClick={() => setCurrentTime(selectedClip.startTime)}
          className="flex items-center gap-1.5 px-2 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded text-[10px] font-bold transition-colors"
          title="Levar agulha ao início do clip"
        >
          <Timer size={12} />
          Ir p/ Início
        </button>
      </div>

      <div className="p-4 space-y-6">
        {/* Transform Section */}
        <PropertySection title="Transformar" icon={<Move size={14} />}>
          <div className="grid grid-cols-2 gap-3">
            <InputField label="X" value={selectedClip.x} onChange={(val) => handleUpdate({ x: parseFloat(val) })} />
            <InputField label="Y" value={selectedClip.y} onChange={(val) => handleUpdate({ y: parseFloat(val) })} />
            <InputField label="Largura" value={selectedClip.width} onChange={(val) => handleUpdate({ width: parseFloat(val) })} />
            <InputField label="Altura" value={selectedClip.height} onChange={(val) => handleUpdate({ height: parseFloat(val) })} />
            <InputField label="Escala" value={selectedClip.scale} step={0.1} onChange={(val) => handleUpdate({ scale: parseFloat(val) })} />
            <InputField label="Rotação" value={selectedClip.rotation} onChange={(val) => handleUpdate({ rotation: parseFloat(val) })} />
          </div>
          
          <div className="grid grid-cols-2 gap-2 mt-2">
            <button 
              onClick={() => handleUpdate({ x: 0, y: 0, width: project.width, height: project.height, scale: 1 })}
              className="px-2 py-1.5 bg-zinc-800 hover:bg-zinc-700 rounded text-[10px] font-bold text-zinc-300 transition-colors"
            >
              Preencher Tela
            </button>
            <button 
              onClick={() => {
                const asset = useVideoStore.getState().assets.find(a => a.id === selectedClip.assetId);
                if (asset && asset.width && asset.height) {
                  const ratio = asset.width / asset.height;
                  const projectRatio = project.width / project.height;
                  let w, h;
                  if (ratio > projectRatio) {
                    w = project.width;
                    h = w / ratio;
                  } else {
                    h = project.height;
                    w = h * ratio;
                  }
                  handleUpdate({ x: (project.width - w) / 2, y: (project.height - h) / 2, width: w, height: h, scale: 1 });
                }
              }}
              className="px-2 py-1.5 bg-zinc-800 hover:bg-zinc-700 rounded text-[10px] font-bold text-zinc-300 transition-colors"
            >
              Ajustar Tela
            </button>
          </div>

          <SliderField label="Opacidade" value={selectedClip.opacity} min={0} max={1} step={0.01} onChange={(val) => handleUpdate({ opacity: val })} />
        </PropertySection>

        {/* Media Section */}
        {(selectedClip.type === 'video' || selectedClip.type === 'audio') && (
          <PropertySection title="Áudio & Vídeo" icon={<Volume2 size={14} />}>
            <div className="space-y-2">
              <SliderField label="Volume" value={selectedClip.volume} min={0} max={2} step={0.01} onChange={(val) => handleUpdate({ volume: val })} />
              <div className="flex flex-col gap-1.5">
                <button 
                  onClick={() => {
                    project.clips.forEach(c => {
                      if (c.type === 'video' || c.type === 'audio') {
                        updateClip(c.id, { volume: selectedClip.volume });
                      }
                    });
                  }}
                  className="w-full px-2 py-1.5 bg-zinc-800 hover:bg-zinc-700 rounded text-[9px] font-bold text-zinc-400 hover:text-white transition-colors border border-zinc-700 uppercase tracking-wider"
                >
                  Aplicar volume a todos os clips
                </button>
                {selectedClip.type === 'audio' && (
                  <button 
                    onClick={() => {
                      const visualClips = project.clips.filter(c => c.type === 'video' || c.type === 'image');
                      if (visualClips.length > 0) {
                        const projectEnd = Math.max(...visualClips.map(c => c.startTime + c.duration));
                        const newDuration = Math.max(0, projectEnd - selectedClip.startTime);
                        handleUpdate({ 
                          duration: newDuration,
                          fadeOutDuration: 2 // Default 2s fade out when adjusting
                        });
                      }
                    }}
                    className="w-full px-2 py-1.5 bg-zinc-800 hover:bg-zinc-700 rounded text-[9px] font-bold text-zinc-400 hover:text-white transition-colors border border-zinc-700 uppercase tracking-wider"
                  >
                    Ajustar ao tempo do projeto (com Fade Out)
                  </button>
                )}
              </div>
            </div>
            <div className="space-y-3 mt-4 pt-4 border-t border-zinc-800">
              <SliderField 
                label="Fade In (s)" 
                value={selectedClip.fadeInDuration || 0} 
                min={0} 
                max={5} 
                step={0.1} 
                onChange={(val) => handleUpdate({ fadeInDuration: val })} 
              />
              <SliderField 
                label="Fade Out (s)" 
                value={selectedClip.fadeOutDuration || 0} 
                min={0} 
                max={5} 
                step={0.1} 
                onChange={(val) => handleUpdate({ fadeOutDuration: val })} 
              />
            </div>
            <div className="grid grid-cols-2 gap-3 mt-4">
              <InputField label="Velocidade" value={selectedClip.speed} step={0.25} onChange={(val) => handleUpdate({ speed: parseFloat(val) })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <InputField label="Fade In" value={selectedClip.fadeIn} step={0.1} onChange={(val) => handleUpdate({ fadeIn: parseFloat(val) })} />
              <InputField label="Fade Out" value={selectedClip.fadeOut} step={0.1} onChange={(val) => handleUpdate({ fadeOut: parseFloat(val) })} />
            </div>
          </PropertySection>
        )}

        {/* Filters Section */}
        <PropertySection title="Cor e Filtros" icon={<Palette size={14} />}>
          <SliderField label="Brilho" value={selectedClip.brightness} min={0} max={2} step={0.01} onChange={(val) => handleUpdate({ brightness: val })} />
          <SliderField label="Contraste" value={selectedClip.contrast} min={0} max={2} step={0.01} onChange={(val) => handleUpdate({ contrast: val })} />
          <SliderField label="Saturação" value={selectedClip.saturation} min={0} max={2} step={0.01} onChange={(val) => handleUpdate({ saturation: val })} />
        </PropertySection>

        {/* Text Section */}
        {selectedClip.type === 'text' && (
          <PropertySection title="Texto" icon={<Type size={14} />}>
            <textarea 
              className="w-full bg-zinc-800 border border-zinc-700 rounded p-2 text-sm focus:border-blue-500 outline-none min-h-[80px]"
              value={selectedClip.text || ''}
              onChange={(e) => handleUpdate({ text: e.target.value })}
            />
            <div className="grid grid-cols-2 gap-3">
              <InputField label="Tamanho" value={selectedClip.fontSize || 24} onChange={(val) => handleUpdate({ fontSize: parseInt(val) })} />
              <div className="flex flex-col gap-1">
                <span className="text-[10px] text-zinc-500 uppercase font-bold">Cor</span>
                <input 
                  type="color" 
                  className="w-full h-8 bg-zinc-800 border border-zinc-700 rounded p-0.5 cursor-pointer"
                  value={selectedClip.color || '#ffffff'}
                  onChange={(e) => handleUpdate({ color: e.target.value })}
                />
              </div>
            </div>
          </PropertySection>
        )}
      </div>
    </div>
  );
}

function PropertySection({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-zinc-400 text-[11px] font-bold uppercase tracking-wider">
        {icon}
        {title}
      </div>
      <div className="space-y-4">
        {children}
      </div>
    </div>
  );
}

function InputField({ label, value, onChange, step = 1 }: { label: string; value: number; onChange: (val: string) => void; step?: number }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[10px] text-zinc-500 uppercase font-bold">{label}</span>
      <input 
        type="number" 
        step={step}
        className="bg-zinc-800 border border-zinc-700 rounded px-2 py-1 text-sm focus:border-blue-500 outline-none w-full"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

function SliderField({ label, value, min, max, step, onChange }: { label: string; value: number; min: number; max: number; step: number; onChange: (val: number) => void }) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between">
        <span className="text-[10px] text-zinc-500 uppercase font-bold">{label}</span>
        <span className="text-[10px] text-zinc-300">{value.toFixed(2)}</span>
      </div>
      <input 
        type="range" 
        min={min} 
        max={max} 
        step={step}
        className="w-full accent-blue-500"
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
      />
    </div>
  );
}
