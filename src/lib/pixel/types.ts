export type SpeciesId = 'dog' | 'cat' | 'fox' | 'frog' | 'bee';

export type WardrobeSlot = 'hat' | 'face' | 'body' | 'extra';

export type PetExpression =
  | 'idle1'
  | 'idle2'
  | 'happy'
  | 'sleep'
  | 'sad'
  | 'eat'
  | 'play'
  | 'shy'
  | 'excited';

export type AnimationState =
  | 'idle'
  | 'walk'
  | 'happy'
  | 'eat'
  | 'sleep'
  | 'play'
  | 'dance'
  | 'bath'
  | 'sad'
  | 'shy'
  | 'excited';

export type MovementStyle = 'bouncy' | 'prowl' | 'dash' | 'hop' | 'hover';

export type MinigameId =
  | 'catch'
  | 'rps'
  | 'memory'
  | 'runner'
  | 'whack'
  | 'simon'
  | 'cups'
  | 'snake';

export type PixelGrid = readonly string[];

export interface SpriteFrame {
  grid: PixelGrid;
  offset?: readonly [number, number];
  slotOffsets?: Partial<Record<WardrobeSlot, readonly [number, number]>>;
  shadowW?: number;
}

export interface AnimationClip {
  fps: number;
  loop: boolean;
  frames: readonly SpriteFrame[];
}

export interface PaletteColors {
  outline: string;
  primary: string;
  secondary: string;
  highlight: string;
  accent: string;
  eye: string;
  white: string;
  blush: string;
}

export interface SlotAnchors {
  hat: readonly [number, number];
  face: readonly [number, number];
  body: readonly [number, number];
  extra: readonly [number, number];
}

export interface SpeciesDefinition {
  id: SpeciesId;
  name: string;
  tagline: string;
  defaultPaletteId: string;
  anchors: SlotAnchors;
  frames: Record<PetExpression, PixelGrid>;
  animations: Record<AnimationState, AnimationClip>;
}

export interface PixelRect {
  x: number;
  y: number;
  w: number;
  color: string;
}
