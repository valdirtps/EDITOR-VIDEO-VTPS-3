import { create } from 'zustand';
import { Project, VideoClip, Track, MediaAsset, AspectRatioPreset, RANDOMIZABLE_TRANSITIONS, TransitionType, TextStylePreset, CustomFontOption, getAspectFitRect } from '../types/video';
import { registerCustomFontInBrowser } from '../utils/fontLoader';

const CUSTOM_STYLES_STORAGE_KEY = 'vtps_custom_text_styles_v1';
const CUSTOM_FONTS_STORAGE_KEY = 'vtps_custom_fonts_v1';

export type PerformanceMode = 'quality' | 'balanced' | 'economy';

export interface PendingDuplicateConfirmation {
  repeatedNames: string[];
  allClips: VideoClip[];
  onlyNewClips: VideoClip[];
}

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
  defaultImageDuration: number;
  pendingDuplicateConfirmation: PendingDuplicateConfirmation | null;
  customTextStyles: TextStylePreset[];
  customFonts: CustomFontOption[];
  hasLoadedTextLibrary: boolean;
  
  // Actions
  setProject: (project: Project) => void;
  setProjectName: (name: string) => void;
  setAspectRatio: (preset: AspectRatioPreset) => void;
  addAsset: (asset: MediaAsset) => void;
  removeAsset: (id: string) => void;
  
  addClip: (clip: VideoClip) => void;
  requestAddClips: (allClips: VideoClip[], onlyNewClips?: VideoClip[]) => boolean;
  resolveDuplicateConfirmation: (choice: 'all' | 'onlyNew' | 'cancel') => void;
  updateClip: (id: string, updates: Partial<VideoClip>, commitToHistory?: boolean) => void;
  setClipDurationRipple: (clipId: string, newDuration: number, commitToHistory?: boolean) => void;
  commitHistorySnapshot: (snapshot: Project) => void;
  finalizeLeftTrimRipple: (clipId: string, initialStartTime: number, snapshotBeforeTrim: Project) => void;
  applyImageDurationToAll: (duration: number, alsoSetDefault?: boolean) => void;
  setDefaultImageDuration: (duration: number) => void;
  removeClip: (id: string) => void;
  splitClip: (clipId: string, splitTime?: number) => void;
  duplicateClip: (clipId: string) => void;
  trimClip: (id: string, newStartTime: number, newDuration: number, newOffset: number) => void;
  applyTransitionToAll: (transition: { in?: any, out?: any }) => void;
  applyRandomTransitions: (options?: { target?: 'in' | 'out' | 'both'; duration?: number }) => void;
  insertAllAssets: (targetTrackId?: string) => boolean;
  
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

  // Custom text style & font actions
  loadCustomTextLibrary: () => void;
  addCustomTextStyle: (preset: TextStylePreset) => void;
  removeCustomTextStyle: (id: string) => void;
  addCustomFont: (font: CustomFontOption) => Promise<void>;
  removeCustomFont: (id: string) => void;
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

function rippleDeleteClips(clips: VideoClip[], idsToDelete: Set<string>): VideoClip[] {
  const deletedList = clips
    .filter((c) => idsToDelete.has(c.id))
    .sort((a, b) => b.startTime - a.startTime);

  let working = clips.filter((c) => !idsToDelete.has(c.id));

  for (const deleted of deletedList) {
    const sameTrack = working
      .filter((c) => c.trackId === deleted.trackId)
      .sort((a, b) => a.startTime - b.startTime);

    const beforeClips = sameTrack.filter((c) => c.startTime < deleted.startTime);
    const afterClips = sameTrack.filter((c) => c.startTime >= deleted.startTime);

    if (afterClips.length === 0) continue;

    const anchorEnd =
      beforeClips.length > 0
        ? Math.max(...beforeClips.map((c) => c.startTime + c.duration))
        : 0;
    const firstAfterStart = afterClips[0].startTime;
    const shift = Math.max(0, firstAfterStart - anchorEnd);

    if (shift > 0) {
      const afterIds = new Set(afterClips.map((c) => c.id));
      working = working.map((c) =>
        afterIds.has(c.id)
          ? { ...c, startTime: Math.max(0, c.startTime - shift) }
          : c
      );
    }
  }

  return working;
}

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
  defaultImageDuration: 5,
  pendingDuplicateConfirmation: null,
  customTextStyles: [],
  customFonts: [],
  hasLoadedTextLibrary: false,
  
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
    const state = get();
    const current = state.project;
    const fittedClips = current.clips.map((clip) => {
      if (clip.type !== 'video' && clip.type !== 'image') return clip;
      const asset = state.assets.find((a) => a.id === clip.assetId);
      const fitRect = getAspectFitRect(
        asset?.width ?? clip.width,
        asset?.height ?? clip.height,
        w,
        h
      );
      return {
        ...clip,
        x: fitRect.x,
        y: fitRect.y,
        width: fitRect.width,
        height: fitRect.height,
      };
    });

    set({
      history: [...state.history.slice(-MAX_HISTORY), current],
      future: [],
      project: {
        ...current,
        width: w,
        height: h,
        aspectRatioPreset: preset,
        clips: fittedClips,
        lastModified: Date.now()
      }
    });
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
    const idsToDelete = new Set(
      current.clips.filter(c => c.assetId === id).map(c => c.id)
    );
    const updatedClips = rippleDeleteClips(current.clips, idsToDelete);
    const maxClipEnd = updatedClips.length > 0
      ? Math.max(...updatedClips.map(c => c.startTime + c.duration))
      : 0;

    set((state) => ({ 
      history: [...state.history.slice(-MAX_HISTORY), current],
      future: [],
      assets: state.assets.filter(a => a.id !== id),
      selectedClipId: state.selectedClipId && idsToDelete.has(state.selectedClipId) ? null : state.selectedClipId,
      currentTime: Math.min(state.currentTime, maxClipEnd),
      project: {
        ...state.project,
        duration: Math.max(DEFAULT_PROJECT.duration, maxClipEnd + 5),
        clips: updatedClips,
        lastModified: Date.now()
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

  requestAddClips: (allClips, onlyNewClipsArg) => {
    if (allClips.length === 0) return false;
    const state = get();
    const { project, assets } = state;

    const isClipRepeated = (clip: VideoClip) => {
      const targetAsset = assets.find((a) => a.id === clip.assetId);
      return project.clips.some((existing) => {
        if (existing.assetId === clip.assetId && clip.assetId !== 'text-asset') {
          return true;
        }
        if (targetAsset) {
          const existingAsset = assets.find((a) => a.id === existing.assetId);
          if (
            existingAsset &&
            existingAsset.type === targetAsset.type &&
            existingAsset.name === targetAsset.name
          ) {
            return true;
          }
        }
        return false;
      });
    };

    const repeatedClips = allClips.filter(isClipRepeated);

    if (repeatedClips.length === 0) {
      const maxEnd = Math.max(
        project.duration,
        ...allClips.map((c) => c.startTime + c.duration + 5)
      );
      set({
        history: [...state.history.slice(-MAX_HISTORY), project],
        future: [],
        selectedClipId: allClips[allClips.length - 1].id,
        project: {
          ...project,
          duration: maxEnd,
          clips: [...project.clips, ...allClips],
          lastModified: Date.now()
        }
      });
      return true;
    }

    const repeatedNames = Array.from(
      new Set(
        repeatedClips.map((c) => {
          const a = assets.find((item) => item.id === c.assetId);
          return a?.name || 'Mídia';
        })
      )
    );

    const onlyNewClips =
      onlyNewClipsArg ?? allClips.filter((c) => !isClipRepeated(c));

    set({
      pendingDuplicateConfirmation: {
        repeatedNames,
        allClips,
        onlyNewClips
      }
    });
    return false;
  },

  resolveDuplicateConfirmation: (choice) => {
    const state = get();
    const pending = state.pendingDuplicateConfirmation;
    if (!pending) return;

    if (choice === 'cancel') {
      set({ pendingDuplicateConfirmation: null });
      return;
    }

    const clipsToInsert =
      choice === 'onlyNew' ? pending.onlyNewClips : pending.allClips;

    if (clipsToInsert.length === 0) {
      set({ pendingDuplicateConfirmation: null });
      return;
    }

    const current = state.project;
    const maxEnd = Math.max(
      current.duration,
      ...clipsToInsert.map((c) => c.startTime + c.duration + 5)
    );

    set({
      pendingDuplicateConfirmation: null,
      history: [...state.history.slice(-MAX_HISTORY), current],
      future: [],
      selectedClipId: clipsToInsert[clipsToInsert.length - 1].id,
      project: {
        ...current,
        duration: maxEnd,
        clips: [...current.clips, ...clipsToInsert],
        lastModified: Date.now()
      }
    });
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

  setDefaultImageDuration: (duration) => {
    const clamped = Math.max(0.5, Math.min(300, Number.isFinite(duration) ? duration : 5));
    set((state) => ({
      defaultImageDuration: clamped,
      assets: state.assets.map((a) =>
        a.type === 'image' ? { ...a, duration: clamped } : a
      ),
    }));
  },

  setClipDurationRipple: (clipId, newDurationRaw, commitToHistory = true) => {
    const state = get();
    const current = state.project;
    const target = current.clips.find((c) => c.id === clipId);
    if (!target) return;

    const clampedDuration = Math.max(0.2, Math.min(3600, Number.isFinite(newDurationRaw) ? newDurationRaw : target.duration));
    const delta = clampedDuration - target.duration;

    const updatedClips = current.clips.map((c) => {
      if (c.id === clipId) {
        return { ...c, duration: clampedDuration };
      }
      if (c.trackId === target.trackId && c.startTime > target.startTime) {
        return { ...c, startTime: Math.max(0, c.startTime + delta) };
      }
      return c;
    });

    const maxClipEnd = updatedClips.length > 0
      ? Math.max(...updatedClips.map((c) => c.startTime + c.duration))
      : 0;

    if (commitToHistory) {
      set({
        history: [...state.history.slice(-MAX_HISTORY), current],
        future: [],
        currentTime: Math.min(state.currentTime, maxClipEnd),
        project: {
          ...current,
          duration: Math.max(DEFAULT_PROJECT.duration, maxClipEnd + 5),
          clips: updatedClips,
          lastModified: Date.now(),
        },
      });
    } else {
      set({
        currentTime: Math.min(state.currentTime, maxClipEnd),
        project: {
          ...current,
          duration: Math.max(DEFAULT_PROJECT.duration, maxClipEnd + 5),
          clips: updatedClips,
          lastModified: Date.now(),
        },
      });
    }
  },

  commitHistorySnapshot: (snapshot) => {
    set((state) => ({
      history: [...state.history.slice(-MAX_HISTORY), snapshot],
      future: [],
    }));
  },

  finalizeLeftTrimRipple: (clipId, initialStartTime, snapshotBeforeTrim) => {
    const state = get();
    const current = state.project;
    const target = current.clips.find((c) => c.id === clipId);
    if (!target) return;

    const sameTrack = current.clips
      .filter((c) => c.trackId === target.trackId && c.id !== clipId)
      .sort((a, b) => a.startTime - b.startTime);

    const beforeClips = sameTrack.filter((c) => c.startTime < initialStartTime);
    const anchorEnd =
      beforeClips.length > 0
        ? Math.max(...beforeClips.map((c) => c.startTime + c.duration))
        : 0;

    const shift = anchorEnd - target.startTime;

    const updatedClips =
      Math.abs(shift) > 0.0001
        ? current.clips.map((c) => {
            if (c.id === clipId) {
              return { ...c, startTime: Math.max(0, anchorEnd) };
            }
            if (c.trackId === target.trackId && c.startTime > initialStartTime) {
              return { ...c, startTime: Math.max(0, c.startTime + shift) };
            }
            return c;
          })
        : current.clips;

    const maxClipEnd = updatedClips.length > 0
      ? Math.max(...updatedClips.map((c) => c.startTime + c.duration))
      : 0;

    set({
      history: [...state.history.slice(-MAX_HISTORY), snapshotBeforeTrim],
      future: [],
      currentTime: Math.min(state.currentTime, maxClipEnd),
      project: {
        ...current,
        duration: Math.max(DEFAULT_PROJECT.duration, maxClipEnd + 5),
        clips: updatedClips,
        lastModified: Date.now(),
      },
    });
  },

  applyImageDurationToAll: (durationRaw, alsoSetDefault = true) => {
    const state = get();
    const current = state.project;
    const clampedDuration = Math.max(0.5, Math.min(300, Number.isFinite(durationRaw) ? durationRaw : 5));

    // Process each track independently sorted by startTime so subsequent clips ripple cleanly
    const clipsByTrack = new Map<string, VideoClip[]>();
    current.clips.forEach((clip) => {
      const list = clipsByTrack.get(clip.trackId) || [];
      list.push(clip);
      clipsByTrack.set(clip.trackId, list);
    });

    const updatedClipsMap = new Map<string, VideoClip>();
    clipsByTrack.forEach((trackClips) => {
      const sorted = [...trackClips].sort((a, b) => a.startTime - b.startTime);
      let cumulativeShift = 0;

      sorted.forEach((clip) => {
        const nextStartTime = Math.max(0, clip.startTime + cumulativeShift);
        if (clip.type === 'image') {
          const delta = clampedDuration - clip.duration;
          cumulativeShift += delta;
          updatedClipsMap.set(clip.id, {
            ...clip,
            startTime: nextStartTime,
            duration: clampedDuration,
          });
        } else {
          updatedClipsMap.set(clip.id, {
            ...clip,
            startTime: nextStartTime,
          });
        }
      });
    });

    const updatedClips = current.clips.map((c) => updatedClipsMap.get(c.id) || c);
    const maxClipEnd = updatedClips.length > 0
      ? Math.max(...updatedClips.map((c) => c.startTime + c.duration))
      : 0;

    set({
      history: [...state.history.slice(-MAX_HISTORY), current],
      future: [],
      defaultImageDuration: alsoSetDefault ? clampedDuration : state.defaultImageDuration,
      assets: alsoSetDefault
        ? state.assets.map((a) => (a.type === 'image' ? { ...a, duration: clampedDuration } : a))
        : state.assets,
      currentTime: Math.min(state.currentTime, maxClipEnd),
      project: {
        ...current,
        duration: Math.max(DEFAULT_PROJECT.duration, maxClipEnd + 5),
        clips: updatedClips,
        lastModified: Date.now(),
      },
    });
  },
  
  removeClip: (id) => {
    const current = get().project;
    if (!current.clips.some(c => c.id === id)) return;

    const updatedClips = rippleDeleteClips(current.clips, new Set([id]));
    const maxClipEnd = updatedClips.length > 0
      ? Math.max(...updatedClips.map(c => c.startTime + c.duration))
      : 0;
    const newDuration = Math.max(DEFAULT_PROJECT.duration, maxClipEnd + 5);

    set((state) => ({
      history: [...state.history.slice(-MAX_HISTORY), current],
      future: [],
      project: {
        ...state.project,
        duration: newDuration,
        clips: updatedClips,
        lastModified: Date.now()
      },
      selectedClipId: state.selectedClipId === id ? null : state.selectedClipId,
      currentTime: Math.min(state.currentTime, maxClipEnd)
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
    if (state.assets.length === 0) return false;
    const current = state.project;
    
    // Video track: use target or first video track or first track
    const videoTrack = current.tracks.find(t => t.id === targetTrackId) || 
                       current.tracks.find(t => t.type === 'video') || 
                       current.tracks[0];
    const audioTrack = current.tracks.find(t => t.type === 'audio') || 
                       current.tracks[current.tracks.length - 1];

    const buildSequentialClips = (assetList: MediaAsset[]) => {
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

      return assetList.map((asset) => {
        const isAudio = asset.type === 'audio';
        const track = isAudio ? audioTrack : videoTrack;
        const startTime = isAudio ? currentAudioTime : currentVideoTime;
        const clipDuration =
          asset.type === 'image' ? state.defaultImageDuration : (asset.duration || 5);

        if (isAudio) {
          currentAudioTime += clipDuration;
        } else {
          currentVideoTime += clipDuration;
        }

        const fitRect = getAspectFitRect(
          asset.width,
          asset.height,
          current.width,
          current.height
        );

        return {
          id: crypto.randomUUID(),
          assetId: asset.id,
          type: asset.type,
          startTime,
          duration: clipDuration,
          offset: 0,
          trackId: track.id,
          zIndex: isAudio ? 0 : 1,
          x: fitRect.x,
          y: fitRect.y,
          width: fitRect.width,
          height: fitRect.height,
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
        } as VideoClip;
      });
    };

    const isAssetAlreadyInTimeline = (asset: MediaAsset) =>
      current.clips.some((existing) => {
        if (existing.assetId === asset.id) return true;
        const existingAsset = state.assets.find((a) => a.id === existing.assetId);
        return (
          existingAsset &&
          existingAsset.type === asset.type &&
          existingAsset.name === asset.name
        );
      });

    const allClips = buildSequentialClips(state.assets);
    const onlyNewClips = buildSequentialClips(
      state.assets.filter((asset) => !isAssetAlreadyInTimeline(asset))
    );

    return get().requestAddClips(allClips, onlyNewClips);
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

  loadCustomTextLibrary: () => {
    if (get().hasLoadedTextLibrary || typeof window === 'undefined') return;
    let loadedStyles: TextStylePreset[] = [];
    let loadedFonts: CustomFontOption[] = [];

    try {
      const rawStyles = window.localStorage.getItem(CUSTOM_STYLES_STORAGE_KEY);
      if (rawStyles) {
        const parsed = JSON.parse(rawStyles);
        if (Array.isArray(parsed)) loadedStyles = parsed;
      }
    } catch {
      // ignore storage errors
    }

    try {
      const rawFonts = window.localStorage.getItem(CUSTOM_FONTS_STORAGE_KEY);
      if (rawFonts) {
        const parsed = JSON.parse(rawFonts);
        if (Array.isArray(parsed)) loadedFonts = parsed;
      }
    } catch {
      // ignore storage errors
    }

    loadedFonts.forEach((font) => {
      void registerCustomFontInBrowser(font);
    });

    set({
      customTextStyles: loadedStyles,
      customFonts: loadedFonts,
      hasLoadedTextLibrary: true,
    });
  },

  addCustomTextStyle: (preset) => {
    const next = [...get().customTextStyles, { ...preset, isCustom: true }];
    try {
      window.localStorage.setItem(CUSTOM_STYLES_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
    set({ customTextStyles: next });
  },

  removeCustomTextStyle: (id) => {
    const next = get().customTextStyles.filter((s) => s.id !== id);
    try {
      window.localStorage.setItem(CUSTOM_STYLES_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
    set({ customTextStyles: next });
  },

  addCustomFont: async (font) => {
    await registerCustomFontInBrowser(font);
    const existing = get().customFonts;
    const alreadyExists = existing.some(
      (f) => f.family.trim().toLowerCase() === font.family.trim().toLowerCase()
    );
    const next = alreadyExists
      ? existing.map((f) =>
          f.family.trim().toLowerCase() === font.family.trim().toLowerCase() ? font : f
        )
      : [...existing, font];

    try {
      window.localStorage.setItem(CUSTOM_FONTS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
    set({ customFonts: next });
  },

  removeCustomFont: (id) => {
    const next = get().customFonts.filter((f) => f.id !== id);
    try {
      window.localStorage.setItem(CUSTOM_FONTS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
    set({ customFonts: next });
  },
}));

