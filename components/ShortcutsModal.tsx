'use client';

import React from 'react';
import { X, Keyboard } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ShortcutsModal({ isOpen, onClose }: ShortcutsModalProps) {
  if (!isOpen) return null;

  const shortcuts = [
    { key: 'Espaço', desc: 'Reproduzir / Pausar playback' },
    { key: 'C', desc: 'Dividir / Cortar clipe na agulha atual (Split)' },
    { key: 'Del / Backspace', desc: 'Excluir clipe selecionado' },
    { key: 'Ctrl + D', desc: 'Duplicar clipe selecionado' },
    { key: 'Ctrl + Z', desc: 'Desfazer última alteração (Undo)' },
    { key: 'Ctrl + Y / Ctrl+Shift+Z', desc: 'Refazer alteração (Redo)' },
    { key: '← / →', desc: 'Avançar / Retroceder 1 frame' },
    { key: 'Home / End', desc: 'Ir para o Início / Fim do projeto' },
    { key: 'F', desc: 'Alternar modo Tela Cheia (Fullscreen)' },
  ];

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
          className="relative w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col"
        >
          <div className="p-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-950/60">
            <div className="flex items-center gap-2">
              <Keyboard size={18} className="text-blue-500" />
              <h2 className="text-base font-semibold text-white">Atalhos de Teclado</h2>
            </div>
            
            <button onClick={onClose} className="p-1 hover:bg-zinc-800 rounded-full text-zinc-400 hover:text-white">
              <X size={18} />
            </button>
          </div>

          <div className="p-4 space-y-2.5">
            {shortcuts.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between text-xs py-1.5 border-b border-zinc-800/60 last:border-none">
                <span className="text-zinc-300 font-medium">{item.desc}</span>
                <kbd className="px-2 py-1 bg-zinc-950 border border-zinc-800 rounded text-zinc-200 font-mono text-[11px] font-semibold">
                  {item.key}
                </kbd>
              </div>
            ))}
          </div>

          <div className="p-3 bg-zinc-950/60 border-t border-zinc-800 text-center">
            <button 
              onClick={onClose}
              className="px-4 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-white rounded-lg text-xs font-semibold transition-colors"
            >
              Entendido
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
