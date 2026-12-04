'use client';

import React, { useSyncExternalStore, useState, useRef, useCallback } from 'react';
import { Navbar } from '@/components/Navbar';
import { MediaLibrary } from '@/components/MediaLibrary';
import { PreviewPanel } from '@/components/PreviewPanel';
import { PropertiesPanel } from '@/components/PropertiesPanel';
import { Timeline } from '@/components/Timeline';
import { DuplicateMediaDialog } from '@/components/DuplicateMediaDialog';
import { GripHorizontal } from 'lucide-react';

const subscribe = () => () => {};
const getSnapshot = () => true;
const getServerSnapshot = () => false;

export default function VideoEditorPage() {
  const isMounted = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  // Default desktop ratio: 67% top preview & inspector, 33% timeline
  const [topHeightPercent, setTopHeightPercent] = useState<number>(67);
  const isResizingRef = useRef(false);
  const mainContainerRef = useRef<HTMLDivElement>(null);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    isResizingRef.current = true;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      if (!isResizingRef.current || !mainContainerRef.current) return;
      const rect = mainContainerRef.current.getBoundingClientRect();
      const relativeY = moveEvent.clientY - rect.top;
      const newPercent = (relativeY / rect.height) * 100;
      // Clamp between 40% and 80% to keep both areas completely usable
      const clamped = Math.max(40, Math.min(80, newPercent));
      setTopHeightPercent(clamped);
    };

    const handleMouseUp = () => {
      isResizingRef.current = false;
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  }, []);

  const resetTo67Percent = () => {
    setTopHeightPercent(67);
  };

  if (!isMounted) {
    return (
      <div className="flex items-center justify-center h-screen w-full bg-zinc-950 text-zinc-300 font-mono text-sm">
        Iniciando Remix Video Editor...
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen w-full bg-zinc-950 text-zinc-100 overflow-hidden select-none font-sans">
      <Navbar />
      
      <div className="flex flex-1 overflow-hidden" ref={mainContainerRef}>
        {/* Left Sidebar: Media Library */}
        <aside className="w-72 lg:w-80 border-r border-zinc-800 flex flex-col shrink-0 bg-zinc-900 z-10">
          <MediaLibrary />
        </aside>
        
        {/* Main Canvas & Inspector & Timeline */}
        <main className="flex-1 flex flex-col overflow-hidden min-w-0">
          {/* Top Section: Viewport & Inspector (Proportion configured to 67% desktop standard) */}
          <div 
            className="flex overflow-hidden min-h-0 relative"
            style={{ height: `${topHeightPercent}%` }}
          >
            <div className="flex-1 relative bg-black flex items-center justify-center overflow-hidden min-w-0">
              <PreviewPanel />
            </div>
            
            {/* Right Sidebar: Properties & Effects */}
            <aside className="w-80 border-l border-zinc-800 bg-zinc-900 flex flex-col overflow-hidden shrink-0 z-10">
              <PropertiesPanel />
            </aside>
          </div>

          {/* Interactive Split Resizer Handle (67% Desktop Ideal) */}
          <div 
            onMouseDown={handleMouseDown}
            className="h-2 bg-zinc-900 hover:bg-blue-600 transition-colors border-y border-zinc-800 cursor-row-resize flex items-center justify-center group relative z-20 shrink-0"
            title="Arrastar para ajustar proporção da tela (Clique duplo para voltar aos 67%)"
            onDoubleClick={resetTo67Percent}
          >
            <div className="w-10 h-1 rounded-full bg-zinc-600 group-hover:bg-white transition-colors" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none bg-zinc-950 px-2 py-0.5 rounded text-[10px] font-mono font-bold text-zinc-200 border border-zinc-700 shadow-lg z-30">
              {Math.round(topHeightPercent)}% / {Math.round(100 - topHeightPercent)}%
            </div>
          </div>
          
          {/* Bottom Section: Multi-Track Timeline (33% of space) */}
          <div 
            className="border-zinc-800 bg-zinc-950 overflow-hidden z-10"
            style={{ height: `calc(${100 - topHeightPercent}% - 8px)` }}
          >
            <Timeline />
          </div>
        </main>
      </div>

      <DuplicateMediaDialog />
    </div>
  );
}
