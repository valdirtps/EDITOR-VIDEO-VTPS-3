'use client';

import React, { useEffect } from 'react';
import { AlertTriangle, Check, Layers, X } from 'lucide-react';
import { useVideoStore } from '@/store/useVideoStore';

export function DuplicateMediaDialog() {
  const { pendingDuplicateConfirmation, resolveDuplicateConfirmation } = useVideoStore();

  useEffect(() => {
    if (!pendingDuplicateConfirmation) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        resolveDuplicateConfirmation('cancel');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [pendingDuplicateConfirmation, resolveDuplicateConfirmation]);

  if (!pendingDuplicateConfirmation) return null;

  const { repeatedNames, allClips, onlyNewClips } = pendingDuplicateConfirmation;
  const isSingle = allClips.length === 1;
  const hasOnlyNewOption = onlyNewClips.length > 0 && onlyNewClips.length < allClips.length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={() => resolveDuplicateConfirmation('cancel')}
      role="dialog"
      aria-modal="true"
      aria-labelledby="duplicate-media-title"
    >
      <div
        className="w-full max-w-md rounded-xl border border-amber-500/40 bg-zinc-900 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3.5 bg-amber-500/10 border-b border-amber-500/20">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0">
              <AlertTriangle size={18} />
            </div>
            <div>
              <h3 id="duplicate-media-title" className="text-sm font-bold text-white">
                Mídia Repetida na Linha do Tempo
              </h3>
              <p className="text-xs text-amber-300/90">
                Confirmação necessária antes de incluir
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => resolveDuplicateConfirmation('cancel')}
            className="p-1.5 rounded-md text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
            title="Fechar"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 space-y-3 text-sm text-zinc-300">
          <p className="leading-relaxed">
            {isSingle
              ? 'Esta mídia já foi adicionada anteriormente à linha do tempo. Deseja incluí-la novamente?'
              : repeatedNames.length === 1
                ? 'Uma das mídias selecionadas já está na linha do tempo. Deseja incluir mesmo assim?'
                : `${repeatedNames.length} mídias selecionadas já estão na linha do tempo. Deseja incluí-las novamente?`}
          </p>

          <div className="max-h-32 overflow-y-auto timeline-scrollbar rounded-lg bg-zinc-950/80 border border-zinc-800 p-2.5 space-y-1.5">
            {repeatedNames.map((name) => (
              <div key={name} className="flex items-center gap-2 text-xs text-amber-200 font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />
                <span className="truncate" title={name}>
                  {name}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="px-4 py-3 bg-zinc-950/70 border-t border-zinc-800 flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => resolveDuplicateConfirmation('cancel')}
            className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 transition-colors cursor-pointer"
          >
            Não Incluir
          </button>

          {hasOnlyNewOption && (
            <button
              type="button"
              onClick={() => resolveDuplicateConfirmation('onlyNew')}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-zinc-800 hover:bg-zinc-700 text-blue-300 hover:text-blue-200 border border-blue-500/40 transition-colors cursor-pointer"
            >
              <Layers size={13} />
              <span>Apenas Novas ({onlyNewClips.length})</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => resolveDuplicateConfirmation('all')}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white shadow-sm transition-colors cursor-pointer"
          >
            <Check size={14} />
            <span>Sim, Incluir na Linha</span>
          </button>
        </div>
      </div>
    </div>
  );
}
