export type LumeMotion = 'rise' | 'slide' | 'dissolve' | 'static';
export type LumeEffect = 'natural' | 'zoom-in' | 'zoom-out' | 'contrast' | 'mono';
export type LumePlacement = 'top' | 'left' | 'center' | 'right';
export type LumeGrade = 'original' | 'natural' | 'soft' | 'warm' | 'cool' | 'silver';
export type LumeCaptionStyle = 'classic' | 'karaoke' | 'pill' | 'pop';
export type LumeTransition = 'none' | 'fade' | 'dissolve' | 'fadeblack' | 'fadewhite' | 'wipeleft' | 'wiperight' | 'wipeup' | 'wipedown' | 'slideleft' | 'slideright' | 'slideup' | 'slidedown' | 'smoothleft' | 'smoothright' | 'smoothup' | 'smoothdown' | 'circleopen' | 'circleclose' | 'radial' | 'zoomin' | 'hblur' | 'pixelize';
export type LumeVoiceProfile = 'original' | 'clean' | 'dialogue' | 'speech' | 'neural';
export type LumeCodec = 'h264' | 'hevc' | 'av1';
export type LumeOverlayMode = 'pip' | 'split-left' | 'split-right' | 'overlay';

export interface LumeWord {
  id: string;
  text: string;
  start: number;
  end: number;
  spaceBefore?: boolean;
  speaker?: string;
  confidence: number;
}

export interface LumeClip {
  id: string;
  start: number;
  end: number;
  repeat?: boolean;
}

export interface LumeShotDesign {
  title?: string;
  label?: string;
  visual?: string;
  asset?: string;
  offset?: number;
  motion?: LumeMotion;
  effect?: LumeEffect;
  placement?: LumePlacement;
  tint?: string;
  captions?: boolean;
  captionStyle?: LumeCaptionStyle;
  focus?: [number, number];
  grade?: LumeGrade;
  lut?: string;
  speed?: number;
  transition?: LumeTransition;
  transitionDuration?: number;
  audioLead?: number;
  audioTrail?: number;
  brightness?: number;
  contrast?: number;
  saturation?: number;
  gamma?: number;
  sharpen?: number;
  gainDb?: number;
}

export interface LumeOverlay {
  id: string;
  asset: string;
  start: number;
  end: number;
  offset?: number;
  mode?: LumeOverlayMode;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  opacity?: number;
}

export interface LumeAudioTrack {
  id: string;
  asset: string;
  at: number;
  start?: number;
  end?: number;
  gainDb?: number;
  duck?: boolean;
  /** What on screen makes this sound. */
  cue?: string;
}

export interface LumeStyle {
  ink: string;
  accent: string;
  paper: string;
  titleFont: string;
  captionFont: string;
  motion: LumeMotion;
  captions: boolean;
  captionStyle?: LumeCaptionStyle;
}

export interface LumeMix {
  voice?: LumeVoiceProfile;
  lufs?: number | null;
}

export interface LumeEdit {
  revision: number;
  clips: LumeClip[];
  designs: Record<string, LumeShotDesign>;
  style: LumeStyle;
  notes: Array<{source: number; beat: string; text: string}>;
  approvals: Record<string, {hash: string; when: string; revision: number}>;
  corrections?: Record<string, string>;
  mix?: LumeMix | null;
  overlays?: LumeOverlay[];
  audioTracks?: LumeAudioTrack[];
  brand?: {logo?: string; font?: string} | null;
  score?: {file: string; sha: string; gain: number; offset: number; seconds: number; bpm?: number; beats?: number[]} | null;
  render?: {key: string; sha: string; engine: string; board: string; master?: string};
}

export interface LumeOperation {
  op: 'set' | 'trim' | 'split' | 'remove' | 'insert' | 'reorder' | 'overlay' | 'audio' | 'correct' | 'note' | 'style' | 'mix';
  id?: string;
  anchor?: string;
  start?: number;
  end?: number;
  at?: number;
  newId?: string;
  word?: string;
  text?: string | null;
  index?: number;
  repeat?: boolean;
  order?: string[];
  asset?: string;
  offset?: number;
  mode?: LumeOverlayMode;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  opacity?: number;
  gainDb?: number;
  duck?: boolean;
  remove?: boolean;
  fields?: Record<string, unknown>;
}

export interface LumeRenderQA {
  engine: string;
  codec: LumeCodec;
  file: string;
  sha: string;
  fps: number;
  duration: number;
  frames: number;
  driftMs: number;
  rendered: number;
  reused: number;
}
