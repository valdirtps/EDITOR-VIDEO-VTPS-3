'use client';

import React from 'react';
import { X, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  progress: number;
  isExporting: boolean;
  error: string | null;
}

export function ExportModal({ isOpen, onClose, progress, isExporting, error }: ExportModalProps) {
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
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="relative w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden"
        >
          <div className="p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-white">Exportando Vídeo</h2>
              {!isExporting && (
                <button onClick={onClose} className="p-1 hover:bg-zinc-800 rounded-full text-zinc-400">
                  <X size={20} />
                </button>
              )}
            </div>

            <div className="space-y-6">
              {error ? (
                <div className="flex flex-col items-center gap-4 py-4 text-center">
                  <div className="w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center text-red-500">
                    <AlertCircle size={32} />
                  </div>
                  <p className="text-red-400">{error}</p>
                  <button 
                    onClick={onClose}
                    className="px-6 py-2 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-white font-medium transition-colors"
                  >
                    Fechar
                  </button>
                </div>
              ) : isExporting ? (
                <div className="space-y-6 py-4">
                  <div className="flex items-center justify-center">
                    <div className="relative w-24 h-24">
                      <svg className="w-full h-full" viewBox="0 0 100 100">
                        <circle 
                          className="text-zinc-800 stroke-current" 
                          strokeWidth="8" 
                          cx="50" cy="50" r="40" fill="transparent" 
                        />
                        <circle 
                          className="text-blue-500 stroke-current transition-all duration-300" 
                          strokeWidth="8" 
                          strokeLinecap="round"
                          cx="50" cy="50" r="40" fill="transparent" 
                          strokeDasharray="251.2"
                          strokeDashoffset={251.2 - (251.2 * progress) / 100}
                        />
                      </svg>
                      <div className="absolute inset-0 flex items-center justify-center text-xl font-bold text-white">
                        {progress}%
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <p className="text-center text-zinc-400 text-sm">Processando frames com FFmpeg.wasm...</p>
                    <div className="w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                      <motion.div 
                        className="h-full bg-blue-500"
                        initial={{ width: 0 }}
                        animate={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>
                </div>
              ) : progress === 100 ? (
                <div className="flex flex-col items-center gap-4 py-4 text-center">
                  <div className="w-16 h-16 rounded-full bg-green-500/10 flex items-center justify-center text-green-500">
                    <CheckCircle2 size={32} />
                  </div>
                  <h3 className="text-lg font-bold text-white">Concluído!</h3>
                  <p className="text-zinc-400 text-sm">Seu vídeo foi renderizado e baixado com sucesso.</p>
                  <button 
                    onClick={onClose}
                    className="px-6 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg text-white font-medium transition-colors"
                  >
                    Excelente
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
