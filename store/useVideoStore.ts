import { create } from 'zustand';
import { Project, VideoClip, Track, MediaAsset } from '../types/video';

interface VideoState {
  project: Project;
  assets: MediaAsset[];
  selectedClipId: string | null;
  currentTime: number;
  isPlaying: boolean;
  zoomLevel: number;
  
  // Actions
  setProject: (project: Project) => void;
  addAsset: (asset: MediaAsset) => void;
  removeAsset: (id: string) => void;
  
  addClip: (clip: VideoClip) => void;
  updateClip: (id: string, updates: Partial<VideoClip>) => void;
  removeClip: (id: string) => void;
  applyTransitionToAll: (transition: { in?: any, out?: any }) => void;
  
  setSelectedClip: (id: string | null) => void;
  setCurrentTime: (time: number | ((prev: number) => number)) => void;
  setIsPlaying: (playing: boolean | ((prev: boolean) => boolean)) => void;
  setZoomLevel: (level: number | ((prev: number) => number)) => void;
  
  // Track actions
  addTrack: (track: Track) => void;
  updateTrack: (id: string, updates: Partial<Track>) => void;
  newProject: () => void;
}

const DEFAULT_PROJECT: Project = {
  id: 'default',
  name: 'New Project',
  width: 1920,
  height: 1080,
  fps: 30,
  duration: 1200,
  tracks: [
    { id: 'video-1', name: 'Video 1', type: 'video', order: 0, locked: false, visible: true },
    { id: 'video-2', name: 'Video 2', type: 'video', order: 1, locked: false, visible: true },
    { id: 'audio-1', name: 'Audio 1', type: 'audio', order: 2, locked: false, visible: true },
    { id: 'text-1', name: 'Text', type: 'text', order: 3, locked: false, visible: true },
  ],
  clips: [],
  lastModified: Date.now(),
};

export const useVideoStore = create<VideoState>((set) => ({
  project: DEFAULT_PROJECT,
  assets: [],
  selectedClipId: null,
  currentTime: 0,
  isPlaying: false,
  zoomLevel: 100, // pixels per second
  
  setProject: (project) => set({ project }),
  addAsset: (asset) => set((state) => ({ assets: [...state.assets, asset] })),
  removeAsset: (id) => set((state) => ({ 
    assets: state.assets.filter(a => a.id !== id),
    project: {
      ...state.project,
      clips: state.project.clips.filter(c => c.assetId !== id)
    }
  })),
  
  addClip: (clip) => set((state) => ({
    project: {
      ...state.project,
      clips: [...state.project.clips, clip]
    }
  })),
  
  updateClip: (id, updates) => set((state) => ({
    project: {
      ...state.project,
      clips: state.project.clips.map(c => c.id === id ? { ...c, ...updates } : c)
    }
  })),
  
  removeClip: (id) => set((state) => ({
    project: {
      ...state.project,
      clips: state.project.clips.filter(c => c.id !== id),
      selectedClipId: state.selectedClipId === id ? null : state.selectedClipId
    }
  })),

  applyTransitionToAll: (transition) => set((state) => ({
    project: {
      ...state.project,
      clips: state.project.clips.map(c => ({
        ...c,
        ...(transition.in !== undefined ? { transitionIn: transition.in } : {}),
        ...(transition.out !== undefined ? { transitionOut: transition.out } : {})
      }))
    }
  })),
  
  setSelectedClip: (id) => set({ selectedClipId: id }),
  setCurrentTime: (time) => set((state) => ({ 
    currentTime: Math.max(0, typeof time === 'function' ? time(state.currentTime) : time) 
  })),
  setIsPlaying: (playing) => set((state) => ({ 
    isPlaying: typeof playing === 'function' ? playing(state.isPlaying) : playing 
  })),
  setZoomLevel: (level) => set((state) => ({ 
    zoomLevel: Math.max(10, Math.min(500, typeof level === 'function' ? level(state.zoomLevel) : level)) 
  })),
  
  addTrack: (track) => set((state) => ({
    project: {
      ...state.project,
      tracks: [...state.project.tracks, track].sort((a, b) => a.order - b.order)
    }
  })),
  
  updateTrack: (id, updates) => set((state) => ({
    project: {
      ...state.project,
      tracks: state.project.tracks.map(t => t.id === id ? { ...t, ...updates } : t)
    }
  })),
  
  newProject: () => set({
    project: {
      ...DEFAULT_PROJECT,
      id: Math.random().toString(36).substr(2, 9),
      lastModified: Date.now()
    },
    assets: [],
    selectedClipId: null,
    currentTime: 0,
    isPlaying: false
  }),
}));
