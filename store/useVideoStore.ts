import { create } from 'zustand';
import { Project, VideoClip, Track, MediaAsset, AspectRatioPreset, RANDOMIZABLE_TRANSITIONS, TransitionType } from '../types/video';

export type PerformanceMode = 'quality' | 'balanced' | 'economy';

interface VideoState {
  project: Project;
  assets: MediaAsset[];
  selectedClipId: string | null;
  currentTime: number;
  isPlaying: boolean;
  zoomLevel: number;
  
  // Interactive tools & settings
  history: Project[];
  future: Project[];
  isSnappingEnabled: boolean;
  showGuides: boolean;
  isLooping: boolean;
  audioScrubbing: boolean;
  performanceMode: PerformanceMode;
  playbackSpeed: number;
  
  // Actions
  setProject: (project: Project) => void;
  setProjectName: (name: string) => void;
  setAspectRatio: (preset: AspectRatioPreset) => void;
  addAsset: (asset: MediaAsset) => void;
  removeAsset: (id: string) => void;
  
  addClip: (clip: VideoClip) => void;
  updateClip: (id: string, updates: Partial<VideoClip>, commitToHistory?: boolean) => void;
  removeClip: (id: string) => void;
  splitClip: (clipId: string, splitTime?: number) => void;
  duplicateClip: (clipId: string) => void;
  trimClip: (id: string, newStartTime: number, newDuration: number, newOffset: number) => void;
  applyTransitionToAll: (transition: { in?: any, out?: any }) => void;
  applyRandomTransitions: (options?: { target?: 'in' | 'out' | 'both'; duration?: number }) => void;
  insertAllAssets: (targetTrackId?: string) => void;
  
  setSelectedClip: (id: string | null) => void;
  setCurrentTime: (time: number | ((prev: number) => number)) => void;
  setIsPlaying: (playing: boolean | ((prev: boolean) => boolean)) => void;
  setZoomLevel: (level: number | ((prev: number) => number)) => void;
  setPlaybackSpeed: (speed: number) => void;
  
  toggleSnapping: () => void;
  toggleGuides: () => void;
  toggleLooping: () => void;
  toggleAudioScrubbing: () => void;
  setPerformanceMode: (mode: PerformanceMode) => void;
  
  undo: () => void;
  redo: () => void;
  
  // Track actions
  addTrack: (track: Track) => void;
  updateTrack: (id: string, updates: Partial<Track>) => void;
  removeTrack: (id: string) => void;
  newProject: () => void;
}

const DEFAULT_PROJECT: Project = {
  id: 'default',
  name: 'Meu Projeto de Vídeo',
  width: 1920,
  height: 1080,
  fps: 30,
  duration: 60, // 60 seconds default clean workspace
  aspectRatioPreset: '16:9',
  tracks: [
    { id: 'text-1', name: 'Textos & Títulos', type: 'text', order: 0, locked: false, visible: true },
    { id: 'video-2', name: 'Vídeo Secundário', type: 'video', order: 1, locked: false, visible: true },
    { id: 'video-1', name: 'Vídeo Principal', type: 'video', order: 2, locked: false, visible: true },
    { id: 'audio-1', name: 'Trilha Sonora', type: 'audio', order: 3, locked: false, visible: true },
  ],
  clips: [],
  lastModified: Date.now(),
};

const MAX_HISTORY = 25;

export const useVideoStore = create<VideoState>((set, get) => ({
  project: DEFAULT_PROJECT,
  assets: [],
  selectedClipId: null,
  currentTime: 0,
  isPlaying: false,
  zoomLevel: 80, // pixels per second
  
  history: [],
  future: [],
  isSnappingEnabled: true,
  showGuides: false,
  isLooping: false,
  audioScrubbing: true,
  performanceMode: 'balanced',
  playbackSpeed: 1,
  
  setProject: (project) => {
    const current = get().project;
    set((state) => ({
      history: [...state.history.slice(-MAX_HISTORY), current],
      future: [],
      project,
      lastModified: Date.now()
    }));
  },
  
  setProjectName: (name) => {
    set((state) => ({
      project: { ...state.project, name, lastModified: Date.now() }
    }));
  },

  setAspectRatio: (preset) => {
    const resolutions: Record<AspectRatioPreset, { w: number; h: number }> = {
      '16:9': { w: 1920, h: 1080 },
      '9:16': { w: 1080, h: 1920 },
      '1:1': { w: 1080, h: 1080 },
      '4:5': { w: 1080, h: 1350 },
      '21:9': { w: 2560, h: 1080 }
    };
    const { w, h } = resolutions[preset] || resolutions['16:9'];
    const current = get().project;
    set((state) => ({
      history: [...state.history.slice(-MAX_HISTORY), current],
      future: [],
      project: {
        ...state.project,
        width: w,
        height: h,
        aspectRatioPreset: preset,
        lastModified: Date.now()
      }
    }));
  },

  addAsset: (asset) => set((state) => ({ assets: [...state.assets, asset] })),
  
  removeAsset: (id) => {
    const assetToRemove = get().assets.find(a => a.id === id);
    if (assetToRemove?.url && assetToRemove.url.startsWith('blob:')) {
      try {
        URL.revokeObjectURL(assetToRemove.url);
      } catch (e) {
        console.warn('Revoke object URL error:', e);
      }
    }
    const current = get().project;
    set((state) => ({ 
      history: [...state.history.slice(-MAX_HISTORY), current],
      future: [],
      assets: state.assets.filter(a => a.id !== id),
      project: {
        ...state.project,
        clips: state.project.clips.filter(c => c.assetId !== id)
      }
    }));
  },
  
  addClip: (clip) => {
    const current = get().project;
    const clipEnd = clip.startTime + clip.duration;
    const newDuration = Math.max(current.duration, clipEnd + 5);
    set((state) => ({
      history: [...state.history.slice(-MAX_HISTORY), current],
      future: [],
      selectedClipId: clip.id,
      project: {
        ...state.project,
        duration: newDuration,
        clips: [...state.project.clips, clip],
        lastModified: Date.now()
      }
    }));
  },
  
  updateClip: (id, updates, commitToHistory = true) => {
    const state = get();
    const clipIndex = state.project.clips.findIndex(c => c.id === id);
    if (clipIndex === -1) return;
    
    const oldClip = state.project.clips[clipIndex];
    const updatedClip = { ...oldClip, ...updates };
    
    // Auto-expand project duration if clip is moved or expanded beyond timeline
    const clipEnd = updatedClip.startTime + updatedClip.duration;
    const newDuration = Math.max(state.project.duration, clipEnd + 2);
    
    const newClips = [...state.project.clips];
    newClips[clipIndex] = updatedClip;
    
    if (commitToHistory) {
      set({
        history: [...state.history.slice(-MAX_HISTORY), state.project],
        future: [],
        project: {
          ...state.project,
          duration: newDuration,
          clips: newClips,
          lastModified: Date.now()
        }
      });
    } else {
      set({
        project: {
          ...state.project,
          duration: newDuration,
          clips: newClips,
          lastModified: Date.now()
        }
      });
    }
  },
  
  removeClip: (id) => {
    const current = get().project;
    set((state) => ({
      history: [...state.history.slice(-MAX_HISTORY), current],
      future: [],
      project: {
        ...state.project,
        clips: state.project.clips.filter(c => c.id !== id),
        lastModified: Date.now()
      },
      selectedClipId: state.selectedClipId === id ? null : state.selectedClipId
    }));
  },

  splitClip: (clipId, splitTimeParam) => {
    const state = get();
    const clip = state.project.clips.find(c => c.id === clipId);
    if (!clip) return;
    
    const splitTime = splitTimeParam ?? state.currentTime;
    // Check if split time is actually within the clip bounds
    if (splitTime <= clip.startTime + 0.1 || splitTime >= clip.startTime + clip.duration - 0.1) {
      return;
    }

    const firstDuration = splitTime - clip.startTime;
    const secondDuration = clip.duration - firstDuration;
    const secondOffset = clip.offset + (firstDuration * clip.speed);

    const firstClip: VideoClip = {
      ...clip,
      duration: firstDuration,
      transitionOut: undefined
    };

    const secondClip: VideoClip = {
      ...clip,
      id: crypto.randomUUID(),
      startTime: splitTime,
      duration: secondDuration,
      offset: secondOffset,
      transitionIn: undefined
    };

    set({
      history: [...state.history.slice(-MAX_HISTORY), state.project],
      future: [],
      selectedClipId: secondClip.id,
      project: {
        ...state.project,
        clips: state.project.clips.map(c => c.id === clip.id ? firstClip : c).concat(secondClip),
        lastModified: Date.now()
      }
    });
  },

  duplicateClip: (clipId) => {
    const state = get();
    const clip = state.project.clips.find(c => c.id === clipId);
    if (!clip) return;

    const newClip: VideoClip = {
      ...clip,
      id: crypto.randomUUID(),
      startTime: clip.startTime + clip.duration + 0.5,
    };

    const newDuration = Math.max(state.project.duration, newClip.startTime + newClip.duration + 5);

    set({
      history: [...state.history.slice(-MAX_HISTORY), state.project],
      future: [],
      selectedClipId: newClip.id,
      project: {
        ...state.project,
        duration: newDuration,
        clips: [...state.project.clips, newClip],
        lastModified: Date.now()
      }
    });
  },

  trimClip: (id, newStartTime, newDuration, newOffset) => {
    const state = get();
    const clip = state.project.clips.find(c => c.id === id);
    if (!clip || newDuration <= 0.1) return;

    set({
      history: [...state.history.slice(-MAX_HISTORY), state.project],
      future: [],
      project: {
        ...state.project,
        clips: state.project.clips.map(c => c.id === id ? {
          ...c,
          startTime: Math.max(0, newStartTime),
          duration: Math.max(0.1, newDuration),
          offset: Math.max(0, newOffset)
        } : c),
        lastModified: Date.now()
      }
    });
  },

  applyTransitionToAll: (transition) => {
    const current = get().project;
    set((state) => ({
      history: [...state.history.slice(-MAX_HISTORY), current],
      future: [],
      project: {
        ...state.project,
        clips: state.project.clips.map(c => ({
          ...c,
          ...(transition.in !== undefined ? { transitionIn: transition.in } : {}),
          ...(transition.out !== undefined ? { transitionOut: transition.out } : {})
        })),
        lastModified: Date.now()
      }
    }));
  },

  applyRandomTransitions: (options) => {
    const current = get().project;
    if (current.clips.length === 0) return;

    const target = options?.target ?? 'out';
    const duration = options?.duration ?? 0.8;
    const hasVisualClips = current.clips.some(c => c.type !== 'audio');

    const pickRandom = (exclude?: TransitionType) => {
      const pool = RANDOMIZABLE_TRANSITIONS.filter(t => t !== exclude);
      return pool[Math.floor(Math.random() * pool.length)];
    };

    let lastIn: TransitionType | undefined;
    let lastOut: TransitionType | undefined;

    const updatedClips = current.clips.map(c => {
      if (hasVisualClips && c.type === 'audio') {
        return c;
      }

      const nextClip = { ...c };
      const maxDur = Math.max(0.2, Math.min(duration, c.duration * 0.4));

      if (target === 'in' || target === 'both') {
        const chosenIn = pickRandom(lastIn);
        lastIn = chosenIn;
        nextClip.transitionIn = { type: chosenIn, duration: maxDur };
      }
      if (target === 'out' || target === 'both') {
        const chosenOut = pickRandom(lastOut);
        lastOut = chosenOut;
        nextClip.transitionOut = { type: chosenOut, duration: maxDur };
      }

      return nextClip;
    });

    set((state) => ({
      history: [...state.history.slice(-MAX_HISTORY), current],
      future: [],
      project: {
        ...state.project,
        clips: updatedClips,
        lastModified: Date.now()
      }
    }));
  },

  insertAllAssets: (targetTrackId) => {
    const state = get();
    if (state.assets.length === 0) return;
    const current = state.project;
    
    // Video track: use target or first video track or first track
    const videoTrack = current.tracks.find(t => t.id === targetTrackId) || 
                       current.tracks.find(t => t.type === 'video') || 
                       current.tracks[0];
    const audioTrack = current.tracks.find(t => t.type === 'audio') || 
                       current.tracks[current.tracks.length - 1];

    let currentVideoTime = 0;
    let currentAudioTime = 0;

    const existingVideoClips = current.clips.filter(c => c.trackId === videoTrack.id);
    if (existingVideoClips.length > 0) {
      currentVideoTime = Math.max(...existingVideoClips.map(c => c.startTime + c.duration));
    }

    const existingAudioClips = current.clips.filter(c => c.trackId === audioTrack.id);
    if (existingAudioClips.length > 0) {
      currentAudioTime = Math.max(...existingAudioClips.map(c => c.startTime + c.duration));
    }

    const newClips: VideoClip[] = [];

    state.assets.forEach((asset) => {
      const isAudio = asset.type === 'audio';
      const track = isAudio ? audioTrack : videoTrack;
      const startTime = isAudio ? currentAudioTime : currentVideoTime;
      const clipDuration = asset.duration || 5;

      newClips.push({
        id: crypto.randomUUID(),
        assetId: asset.id,
        type: asset.type,
        startTime,
        duration: clipDuration,
        offset: 0,
        trackId: track.id,
        zIndex: isAudio ? 0 : 1,
        x: 0,
        y: 0,
        width: current.width,
        height: current.height,
        scale: 1,
        rotation: 0,
        opacity: 1,
        volume: 1,
        speed: 1,
        muted: false,
        fadeIn: 0,
        fadeOut: 0,
        brightness: 1,
        contrast: 1,
        saturation: 1,
        effects: []
      });

      if (isAudio) {
        currentAudioTime += clipDuration;
      } else {
        currentVideoTime += clipDuration;
      }
    });

    const maxEnd = Math.max(currentVideoTime, currentAudioTime, current.duration);

    set({
      history: [...state.history.slice(-MAX_HISTORY), current],
      future: [],
      project: {
        ...current,
        duration: Math.max(current.duration, maxEnd + 5),
        clips: [...current.clips, ...newClips],
        lastModified: Date.now()
      }
    });
  },
  
  setSelectedClip: (id) => set({ selectedClipId: id }),
  
  setCurrentTime: (time) => set((state) => {
    const resolvedTime = Math.max(0, typeof time === 'function' ? time(state.currentTime) : time);
    return { currentTime: resolvedTime };
  }),
  
  setIsPlaying: (playing) => set((state) => ({ 
    isPlaying: typeof playing === 'function' ? playing(state.isPlaying) : playing 
  })),
  
  setZoomLevel: (level) => set((state) => ({ 
    zoomLevel: Math.max(10, Math.min(500, typeof level === 'function' ? level(state.zoomLevel) : level)) 
  })),

  setPlaybackSpeed: (speed) => set({ playbackSpeed: speed }),

  toggleSnapping: () => set((state) => ({ isSnappingEnabled: !state.isSnappingEnabled })),
  toggleGuides: () => set((state) => ({ showGuides: !state.showGuides })),
  toggleLooping: () => set((state) => ({ isLooping: !state.isLooping })),
  toggleAudioScrubbing: () => set((state) => ({ audioScrubbing: !state.audioScrubbing })),
  setPerformanceMode: (mode) => set({ performanceMode: mode }),

  undo: () => {
    const { history, project, future } = get();
    if (history.length === 0) return;
    const previous = history[history.length - 1];
    const newHistory = history.slice(0, -1);
    set({
      project: previous,
      history: newHistory,
      future: [project, ...future],
      selectedClipId: null
    });
  },

  redo: () => {
    const { history, project, future } = get();
    if (future.length === 0) return;
    const next = future[0];
    const newFuture = future.slice(1);
    set({
      project: next,
      history: [...history, project],
      future: newFuture,
      selectedClipId: null
    });
  },
  
  addTrack: (track) => {
    const current = get().project;
    set((state) => ({
      history: [...state.history.slice(-MAX_HISTORY), current],
      future: [],
      project: {
        ...state.project,
        tracks: [...state.project.tracks, track].sort((a, b) => a.order - b.order),
        lastModified: Date.now()
      }
    }));
  },
  
  updateTrack: (id, updates) => set((state) => ({
    project: {
      ...state.project,
      tracks: state.project.tracks.map(t => t.id === id ? { ...t, ...updates } : t)
    }
  })),

  removeTrack: (id) => {
    const current = get().project;
    set((state) => ({
      history: [...state.history.slice(-MAX_HISTORY), current],
      future: [],
      project: {
        ...state.project,
        tracks: state.project.tracks.filter(t => t.id !== id),
        clips: state.project.clips.filter(c => c.trackId !== id),
        lastModified: Date.now()
      }
    }));
  },
  
  newProject: () => {
    // Revoke previous blob URLs to prevent memory leak
    get().assets.forEach(asset => {
      if (asset.url.startsWith('blob:')) {
        try { URL.revokeObjectURL(asset.url); } catch (e) {}
      }
    });

    set({
      project: {
        ...DEFAULT_PROJECT,
        id: Math.random().toString(36).substring(2, 11),
        lastModified: Date.now()
      },
      assets: [],
      selectedClipId: null,
      currentTime: 0,
      isPlaying: false,
      history: [],
      future: []
    });
  },
}));

