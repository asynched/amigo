export type SpeciesId = 'dog' | 'cat' | 'fox' | 'frog' | 'bee';

export type WardrobeSlot = 'hat' | 'face' | 'body' | 'extra';

export type PetExpression = 'idle1' | 'idle2' | 'happy' | 'sleep' | 'sad' | 'eat';

export type PixelGrid = readonly string[];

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
}

export interface PixelRect {
  x: number;
  y: number;
  w: number;
  color: string;
}
