'use client';

import React, { useEffect, useState } from 'react';
import { X, FolderOpen, Save, Trash2, Calendar, Film, Download, Upload } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Project } from '@/types/video';
import { listProjects, deleteProject } from '@/utils/db';
import { useVideoStore } from '@/store/useVideoStore';

interface ProjectsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ProjectsModal({ isOpen, onClose }: ProjectsModalProps) {
  const { setProject, project: currentProject } = useVideoStore();
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    let isSubscribed = true;
    listProjects()
      .then((all) => {
        if (isSubscribed) {
          setProjects(all || []);
          setIsLoading(false);
        }
      })
      .catch((e) => {
        console.error('Error fetching projects:', e);
        if (isSubscribed) setIsLoading(false);
      });

    return () => {
      isSubscribed = false;
    };
  }, [isOpen]);

  const refreshProjects = async () => {
    try {
      const all = await listProjects();
      setProjects(all || []);
    } catch (e) {
      console.error(e);
    }
  };


  const handleOpen = (proj: Project) => {
    setProject(proj);
    onClose();
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Deseja excluir este projeto salvo?')) {
      await deleteProject(id);
      refreshProjects();
    }

  };

  const handleExportJSON = (proj: Project, e: React.MouseEvent) => {
    e.stopPropagation();
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(proj, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `${proj.name || 'projeto'}.vtps.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (parsed.tracks && parsed.clips) {
          setProject(parsed);
          onClose();
        } else {
          alert('Arquivo de projeto inválido');
        }
      } catch (err) {
        alert('Erro ao carregar arquivo JSON');
      }
    };
    reader.readAsText(file);
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/80 backdrop-blur-sm" 
        />
        
        <motion.div 
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="relative w-full max-w-xl bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
        >
          {/* Header */}
          <div className="p-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-950/60">
            <div className="flex items-center gap-2">
              <FolderOpen size={18} className="text-blue-500" />
              <h2 className="text-base font-semibold text-white">Projetos Salvos</h2>
            </div>
            
            <div className="flex items-center gap-2">
              <label className="flex items-center gap-1.5 px-2.5 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white rounded-md text-xs font-medium cursor-pointer transition-colors border border-zinc-700">
                <Upload size={13} />
                <span>Importar JSON</span>
                <input type="file" accept=".json" onChange={handleImportJSON} className="hidden" />
              </label>

              <button onClick={onClose} className="p-1 hover:bg-zinc-800 rounded-full text-zinc-400 hover:text-white">
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Project List */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {isLoading ? (
              <div className="py-12 text-center text-xs text-zinc-500 font-mono">
                Carregando projetos...
              </div>
            ) : projects.length === 0 ? (
              <div className="py-16 text-center text-zinc-500 space-y-2">
                <Film size={36} className="mx-auto text-zinc-600" />
                <p className="text-sm font-medium text-zinc-300">Nenhum projeto salvo no armazenamento local</p>
                <p className="text-xs text-zinc-500">Clique em &quot;Salvar&quot; na barra superior para guardar seus projetos no navegador.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {projects.map((proj) => {
                  const isCurrent = proj.id === currentProject.id;
                  const dateStr = proj.lastModified ? new Date(proj.lastModified).toLocaleDateString('pt-BR', {
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  }) : 'Data recente';

                  return (
                    <div
                      key={proj.id}
                      onClick={() => handleOpen(proj)}
                      className={`p-3.5 rounded-xl border flex items-center justify-between transition-all cursor-pointer group ${
                        isCurrent 
                          ? 'border-blue-500 bg-blue-600/10' 
                          : 'border-zinc-800/80 bg-zinc-950/40 hover:border-zinc-700 hover:bg-zinc-800/40'
                      }`}
                    >
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-semibold text-white truncate">{proj.name || 'Sem título'}</p>
                          {isCurrent && (
                            <span className="text-[10px] bg-blue-600/20 text-blue-400 font-bold px-1.5 py-0.2 rounded border border-blue-500/30">
                              Atual
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-3 text-[11px] text-zinc-400 font-mono">
                          <span>{proj.width}x{proj.height}</span>
                          <span>·</span>
                          <span>{proj.clips.length} clipes</span>
                          <span>·</span>
                          <span className="text-zinc-500 flex items-center gap-1">
                            <Calendar size={11} />
                            {dateStr}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 ml-4 opacity-75 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={(e) => handleExportJSON(proj, e)}
                          className="p-1.5 hover:bg-zinc-800 text-zinc-400 hover:text-blue-400 rounded transition-colors"
                          title="Exportar arquivo .json"
                        >
                          <Download size={15} />
                        </button>
                        <button
                          onClick={(e) => handleDelete(proj.id, e)}
                          className="p-1.5 hover:bg-rose-500/20 text-zinc-400 hover:text-rose-400 rounded transition-colors"
                          title="Excluir do armazenamento"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
