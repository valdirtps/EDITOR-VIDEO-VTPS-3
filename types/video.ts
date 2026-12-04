export type MediaType = 'video' | 'audio' | 'image' | 'text' | 'effect' | 'subtitle';

export interface MediaAsset {
  id: string;
  name: string;
  type: MediaType;
  url: string;
  thumbnailUrl?: string;
  duration?: number; // in seconds
  width?: number;
  height?: number;
  file?: File;
}

export interface ClipEffect {
  type: 'filter' | 'transition';
  name: string;
  properties: Record<string, any>;
}

export type TransitionType = 'none' | 'crossfade' | 'fade-to-black' | 'fade-to-white' | 'wipe-left' | 'wipe-right' | 'wipe-up' | 'wipe-down' | 'zoom' | 'funnel' | 'puzzle' | 'star';

export const RANDOMIZABLE_TRANSITIONS: Exclude<TransitionType, 'none'>[] = [
  'crossfade',
  'fade-to-black',
  'fade-to-white',
  'wipe-left',
  'wipe-right',
  'wipe-up',
  'wipe-down',
  'zoom',
  'funnel',
  'puzzle',
  'star',
];

export interface TransitionEffect {
  type: TransitionType;
  duration: number; // in seconds
}

export interface VideoClip {
  id: string;
  assetId: string;
  type: MediaType;
  startTime: number; // Start time on the timeline (seconds)
  duration: number; // Duration of the clip (seconds)
  offset: number; // Offset from the start of the asset (seconds)
  trackId: string;
  zIndex: number;
  
  // Transform
  x: number;
  y: number;
  width: number;
  height: number;
  scale: number;
  rotation: number;
  opacity: number;
  
  // Video/Audio specific
  volume: number;
  fadeInDuration?: number;
  fadeOutDuration?: number;
  speed: number;
  muted: boolean;
  fadeIn: number;
  fadeOut: number;
  
  // Transitions
  transitionIn?: TransitionEffect;
  transitionOut?: TransitionEffect;

  // Visual specific
  brightness: number;
  contrast: number;
  saturation: number;
  sepia?: number;
  grayscale?: number;
  blur?: number;
  hueRotate?: number;
  
  // Text specific
  text?: string;
  fontSize?: number;
  fontFamily?: string;
  color?: string;
  backgroundColor?: string;
  textAlign?: 'left' | 'center' | 'right';
  
  effects: ClipEffect[];
}

export interface Track {
  id: string;
  name: string;
  type: MediaType;
  order: number;
  locked: boolean;
  visible: boolean;
  muted?: boolean;
  volume?: number;
}

export type AspectRatioPreset = '16:9' | '9:16' | '1:1' | '4:5' | '21:9';

export interface Project {
  id: string;
  name: string;
  width: number;
  height: number;
  fps: number;
  duration: number;
  aspectRatioPreset?: AspectRatioPreset;
  tracks: Track[];
  clips: VideoClip[];
  lastModified: number;
}

