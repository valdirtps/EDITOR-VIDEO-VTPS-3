'use client';

import React, { useRef } from 'react';
import { 
  Plus, 
  Video, 
  Image as ImageIcon, 
  Music, 
  FileText,
  Upload,
  Trash2,
  GripVertical
} from 'lucide-react';
import { useVideoStore } from '@/store/useVideoStore';
import { MediaAsset } from '@/types/video';

export function MediaLibrary() {
  const { assets, addAsset, removeAsset } = useVideoStore();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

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
      
      if (type === 'video' || type === 'audio' || type === 'image') {
        const dimensions = await new Promise<{duration?: number, width: number, height: number}>((resolve) => {
          if (type === 'image') {
            const img = new Image();
            img.src = url;
            img.onload = () => resolve({ width: img.width, height: img.height });
            img.onerror = () => resolve({ width: 1920, height: 1080 });
          } else {
            const media = document.createElement(type === 'video' ? 'video' : 'audio');
            media.src = url;
            media.onloadedmetadata = () => resolve({ 
              duration: media.duration, 
              width: (media as HTMLVideoElement).videoWidth || 1920, 
              height: (media as HTMLVideoElement).videoHeight || 1080 
            });
            media.onerror = () => resolve({ width: 1920, height: 1080 });
          }
        });
        duration = dimensions.duration || 5;
        width = dimensions.width;
        height = dimensions.height;
      }

      const asset: MediaAsset = {
        id,
        name: file.name,
        type,
        url,
        file,
        duration,
        width,
        height
      };

      addAsset(asset);
    }
  };

  return (
    <div className="flex flex-col h-full bg-zinc-900 border-r border-zinc-800">
      <div className="p-4 border-b border-zinc-800 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider">Mídia</h2>
        <div className="flex items-center gap-2">
          {assets.length > 0 && (
            <div 
              draggable
              onDragStart={(e) => {
                e.dataTransfer.setData('allAssets', 'true');
              }}
              className="p-1 hover:bg-zinc-800 rounded-md text-zinc-400 hover:text-blue-500 transition-colors cursor-grab active:cursor-grabbing flex items-center gap-1 border border-zinc-800 hover:border-blue-500/50 px-2"
              title="Arrastar todos os clipes"
            >
              <GripVertical size={16} />
              <span className="text-[10px] font-bold">TUDO</span>
            </div>
          )}
          <button 
            onClick={() => fileInputRef.current?.click()}
            className="p-1 hover:bg-zinc-800 rounded-md text-blue-500 transition-colors"
            title="Importar Mídia"
          >
            <Plus size={20} />
          </button>
        </div>
        <input 
          type="file" 
          ref={fileInputRef} 
          className="hidden" 
          multiple 
          accept="video/*,image/*,audio/*"
          onChange={handleFileUpload}
        />
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {assets.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-zinc-500 gap-4 text-center">
            <Upload size={48} strokeWidth={1} />
            <p className="text-sm">Arraste seus arquivos aqui ou clique no botão +</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {assets.map((asset) => (
              <div 
                key={asset.id}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData('assetId', asset.id);
                }}
                className="group relative aspect-video bg-zinc-800 rounded-lg overflow-hidden border border-zinc-700 hover:border-blue-500 transition-all cursor-grab active:cursor-grabbing"
              >
                {asset.type === 'image' ? (
                  <img src={asset.url} alt={asset.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    {asset.type === 'video' ? <Video size={32} className="text-zinc-600" /> : <Music size={32} className="text-zinc-600" />}
                  </div>
                )}
                
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-2">
                  <p className="text-[10px] truncate text-white mb-1">{asset.name}</p>
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      removeAsset(asset.id);
                    }}
                    className="self-end p-1 hover:bg-red-500/20 rounded text-red-500 transition-colors"
                  >
                    <Trash2 size={12} />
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
