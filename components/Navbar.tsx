'use client';

import React, { useState } from 'react';
import { 
  FileVideo, 
  FolderOpen, 
  Save, 
  Download, 
  Settings, 
  PlusCircle,
  Undo2,
  Redo2
} from 'lucide-react';
import { useVideoStore } from '@/store/useVideoStore';
import { useExport } from '@/hooks/useExport';
import { ExportModal } from './ExportModal';

export function Navbar() {
  const { project, newProject } = useVideoStore();
  const { exportVideo, isExporting, progress, error } = useExport();
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleNew = () => {
    if (confirm('Tem certeza que deseja iniciar um novo projeto? Todas as alterações não salvas serão perdidas.')) {
      newProject();
    }
  };

  const handleExport = async () => {
    setIsModalOpen(true);
    await exportVideo();
  };

  return (
    <nav className="h-14 border-b border-zinc-800 bg-zinc-900 flex items-center justify-between px-4 z-50">
      <ExportModal 
        isOpen={isModalOpen} 
        onClose={() => !isExporting && setIsModalOpen(false)}
        isExporting={isExporting}
        progress={progress}
        error={error}
      />
      
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2 font-bold text-lg text-white mr-4">
          <FileVideo className="text-blue-500" />
          <span>VideoEditor Pro</span>
        </div>
        
        <div className="flex items-center gap-1">
          <NavButton icon={<PlusCircle size={18} />} label="Novo" onClick={handleNew} />
          <NavButton icon={<FolderOpen size={18} />} label="Abrir" />
          <NavButton icon={<Save size={18} />} label="Salvar" />
        </div>
        
        <div className="h-6 w-px bg-zinc-800 mx-2" />
        
        <div className="flex items-center gap-1">
          <NavButton icon={<Undo2 size={18} />} label="" />
          <NavButton icon={<Redo2 size={18} />} label="" />
        </div>
      </div>

      <div className="flex-1 flex justify-center">
        <div className="px-3 py-1 bg-zinc-800 rounded-md text-sm font-medium border border-zinc-700">
          {project.name}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <NavButton icon={<Settings size={18} />} label="Configurações" />
        <button 
          onClick={handleExport}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-1.5 rounded-md text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          disabled={isExporting}
        >
          <Download size={18} />
          <span>Exportar</span>
        </button>
      </div>
    </nav>
  );
}

function NavButton({ icon, label, onClick }: { icon: React.ReactNode; label: string; onClick?: () => void }) {
  return (
    <button 
      onClick={onClick}
      className="flex items-center gap-1.5 px-3 py-1.5 hover:bg-zinc-800 rounded-md text-zinc-300 hover:text-white transition-colors text-sm font-medium"
    >
      {icon}
      {label && <span>{label}</span>}
    </button>
  );
}
