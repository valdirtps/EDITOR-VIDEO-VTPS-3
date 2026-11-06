'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { 
  FileVideo, 
  FolderOpen, 
  Save, 
  Download, 
  PlusCircle,
  Undo2,
  Redo2,
  Keyboard,
  CheckCircle2
} from 'lucide-react';
import { useVideoStore } from '@/store/useVideoStore';
import { useExport } from '@/hooks/useExport';
import { ExportModal } from './ExportModal';
import { ProjectsModal } from './ProjectsModal';
import { ShortcutsModal } from './ShortcutsModal';
import { saveProject } from '@/utils/db';

export function Navbar() {
  const { project, newProject, undo, redo, history, future, setProjectName } = useVideoStore();
  const { exportVideo, isExporting, progress, error } = useExport();
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isProjectsModalOpen, setIsProjectsModalOpen] = useState(false);
  const [isShortcutsModalOpen, setIsShortcutsModalOpen] = useState(false);
  const [saveToast, setSaveToast] = useState(false);

  const handleNew = () => {
    if (confirm('Iniciar um novo projeto? Todas as alterações não salvas serão perdidas.')) {
      newProject();
    }
  };

  const handleSave = async () => {
    try {
      await saveProject(project);
      setSaveToast(true);
      setTimeout(() => setSaveToast(false), 2500);
    } catch (e) {
      console.error('Save error:', e);
    }
  };

  const handleExport = async () => {
    setIsExportModalOpen(true);
    await exportVideo();
  };

  return (
    <header className="h-14 border-b border-zinc-800 bg-zinc-900/90 backdrop-blur-md flex items-center justify-between px-4 z-50 gap-6 select-none shrink-0">
      <ExportModal 
        isOpen={isExportModalOpen} 
        onClose={() => !isExporting && setIsExportModalOpen(false)}
        isExporting={isExporting}
        progress={progress}
        error={error}
      />

      <ProjectsModal 
        isOpen={isProjectsModalOpen} 
        onClose={() => setIsProjectsModalOpen(false)} 
      />

      <ShortcutsModal 
        isOpen={isShortcutsModalOpen} 
        onClose={() => setIsShortcutsModalOpen(false)} 
      />
      
      {/* Zone 1: Wordmark */}
      <div className="flex items-center gap-3">
        <Link href="/" className="flex items-center gap-2 font-bold text-base tracking-tight text-white whitespace-nowrap shrink-0 group">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white shadow-md shadow-blue-600/30">
            <FileVideo size={18} />
          </div>
          <span>Remix Editor</span>
        </Link>

        {/* Project Name Editable Input */}
        <div className="hidden lg:flex items-center ml-2 border border-zinc-800 rounded-md px-3 py-1.5 bg-zinc-950/60 focus-within:border-blue-500/80 transition-colors">
          <input 
            type="text"
            value={project.name}
            onChange={(e) => setProjectName(e.target.value)}
            className="bg-transparent text-sm font-semibold text-zinc-100 outline-none w-48 truncate placeholder-zinc-400"
            placeholder="Nome do projeto..."
          />
        </div>
      </div>

      {/* Zone 2: Navigation & Workflow Controls */}
      <nav className="flex items-center gap-2 text-sm font-medium text-zinc-200">
        <button 
          onClick={handleNew}
          className="flex items-center gap-1.5 px-3 py-1.5 hover:bg-zinc-800 rounded-md transition-colors whitespace-nowrap shrink-0"
        >
          <PlusCircle size={16} className="text-zinc-400" />
          <span>Novo</span>
        </button>

        <button 
          onClick={() => setIsProjectsModalOpen(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 hover:bg-zinc-800 rounded-md transition-colors whitespace-nowrap shrink-0"
        >
          <FolderOpen size={16} className="text-zinc-400" />
          <span>Abrir</span>
        </button>

        <button 
          onClick={handleSave}
          className="flex items-center gap-1.5 px-3 py-1.5 hover:bg-zinc-800 rounded-md transition-colors whitespace-nowrap shrink-0 relative"
        >
          <Save size={16} className="text-zinc-400" />
          <span>Salvar</span>
          {saveToast && (
            <span className="absolute -bottom-8 left-1/2 -translate-x-1/2 bg-emerald-600 text-white text-xs font-bold px-2.5 py-0.5 rounded shadow-lg whitespace-nowrap flex items-center gap-1">
              <CheckCircle2 size={12} /> Salvo!
            </span>
          )}
        </button>

        <div className="h-4 w-px bg-zinc-800 mx-1 hidden sm:block" />

        {/* Undo / Redo */}
        <div className="flex items-center gap-1">
          <button 
            onClick={undo}
            disabled={history.length === 0}
            className="p-2 hover:bg-zinc-800 rounded-md text-zinc-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            title="Desfazer (Ctrl+Z)"
          >
            <Undo2 size={16} />
          </button>
          <button 
            onClick={redo}
            disabled={future.length === 0}
            className="p-2 hover:bg-zinc-800 rounded-md text-zinc-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            title="Refazer (Ctrl+Y)"
          >
            <Redo2 size={16} />
          </button>
        </div>

        <div className="h-4 w-px bg-zinc-800 mx-1 hidden md:block" />

        <button 
          onClick={() => setIsShortcutsModalOpen(true)}
          className="hidden md:flex items-center gap-1.5 px-3 py-1.5 hover:bg-zinc-800 rounded-md transition-colors whitespace-nowrap shrink-0 text-zinc-300 hover:text-white"
          title="Ver atalhos de teclado"
        >
          <Keyboard size={16} />
          <span>Atalhos</span>
        </button>
      </nav>

      {/* Zone 3: Primary Action */}
      <div className="flex items-center gap-3 shrink-0">
        <button 
          onClick={handleExport}
          disabled={isExporting}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg text-sm font-bold transition-all shadow-md shadow-blue-600/20 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download size={16} />
          <span>Exportar Vídeo</span>
        </button>
      </div>

    </header>
  );
}
