'use client';

import React, { useState, useEffect } from 'react';
import { Navbar } from '@/components/Navbar';
import { MediaLibrary } from '@/components/MediaLibrary';
import { PreviewPanel } from '@/components/PreviewPanel';
import { PropertiesPanel } from '@/components/PropertiesPanel';
import { Timeline } from '@/components/Timeline';
import { useVideoStore } from '@/store/useVideoStore';

export default function VideoEditorPage() {
  const { project, isPlaying } = useVideoStore();
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsMounted(true);
  }, []);

  if (!isMounted) return null;

  return (
    <div className="flex flex-col h-screen w-full bg-zinc-950 text-zinc-100 overflow-hidden select-none">
      <Navbar />
      
      <div className="flex flex-1 overflow-hidden">
        <aside className="w-64 border-r border-zinc-800 flex flex-col">
          <MediaLibrary />
        </aside>
        
        <main className="flex-1 flex flex-col overflow-hidden">
          <div className="flex-1 flex overflow-hidden">
            <div className="flex-1 relative bg-black flex items-center justify-center overflow-hidden">
              <PreviewPanel />
            </div>
            
            <aside className="w-80 border-l border-zinc-800 bg-zinc-900 overflow-y-auto">
              <PropertiesPanel />
            </aside>
          </div>
          
          <div className="h-[40%] border-t border-zinc-800 bg-zinc-900">
            <Timeline />
          </div>
        </main>
      </div>
    </div>
  );
}
