export type NooncutMotion = 'rise' | 'slide' | 'dissolve' | 'static';
export type NooncutEffect = 'natural' | 'zoom-in' | 'zoom-out' | 'contrast' | 'mono';
export type NooncutPlacement = 'top' | 'left' | 'center' | 'right';
export type NooncutGrade = 'original' | 'natural' | 'soft' | 'warm' | 'cool' | 'silver';
export type NooncutCaptionStyle = 'classic' | 'karaoke' | 'pill' | 'pop';
export type NooncutTransition = 'none' | 'fade' | 'dissolve' | 'fadeblack' | 'fadewhite' | 'wipeleft' | 'wiperight' | 'wipeup' | 'wipedown' | 'slideleft' | 'slideright' | 'slideup' | 'slidedown' | 'smoothleft' | 'smoothright' | 'smoothup' | 'smoothdown' | 'circleopen' | 'circleclose' | 'radial' | 'zoomin' | 'hblur' | 'pixelize';
export type NooncutVoiceProfile = 'original' | 'clean' | 'dialogue' | 'speech' | 'neural';
export type NooncutCodec = 'h264' | 'hevc' | 'av1';
export type NooncutOverlayMode = 'pip' | 'split-left' | 'split-right' | 'overlay';

export interface NooncutWord {
  id: string;
  text: string;
  start: number;
  end: number;
  spaceBefore?: boolean;
  speaker?: string;
  confidence: number;
}

export interface NooncutClip {
  id: string;
  start: number;
  end: number;
  repeat?: boolean;
}

export interface NooncutShotDesign {
  title?: string;
  label?: string;
  visual?: string;
  asset?: string;
  offset?: number;
  motion?: NooncutMotion;
  effect?: NooncutEffect;
  placement?: NooncutPlacement;
  tint?: string;
  captions?: boolean;
  captionStyle?: NooncutCaptionStyle;
  focus?: [number, number];
  grade?: NooncutGrade;
  lut?: string;
  speed?: number;
  transition?: NooncutTransition;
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

export interface NooncutOverlay {
  id: string;
  asset: string;
  start: number;
  end: number;
  offset?: number;
  mode?: NooncutOverlayMode;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  opacity?: number;
}

export interface NooncutAudioTrack {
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

export interface NooncutStyle {
  ink: string;
  accent: string;
  paper: string;
  titleFont: string;
  captionFont: string;
  motion: NooncutMotion;
  captions: boolean;
  captionStyle?: NooncutCaptionStyle;
}

export interface NooncutMix {
  voice?: NooncutVoiceProfile;
  lufs?: number | null;
}

export interface NooncutEdit {
  revision: number;
  clips: NooncutClip[];
  designs: Record<string, NooncutShotDesign>;
  style: NooncutStyle;
  notes: Array<{source: number; beat: string; text: string}>;
  approvals: Record<string, {hash: string; when: string; revision: number}>;
  corrections?: Record<string, string>;
  mix?: NooncutMix | null;
  overlays?: NooncutOverlay[];
  audioTracks?: NooncutAudioTrack[];
  brand?: {logo?: string; font?: string} | null;
  score?: {file: string; sha: string; gain: number; offset: number; seconds: number; bpm?: number; beats?: number[]} | null;
  render?: {key: string; sha: string; engine: string; board: string; master?: string};
}

export interface NooncutOperation {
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
  mode?: NooncutOverlayMode;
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

export interface NooncutRenderQA {
  engine: string;
  codec: NooncutCodec;
  file: string;
  sha: string;
  fps: number;
  duration: number;
  frames: number;
  driftMs: number;
  rendered: number;
  reused: number;
}
