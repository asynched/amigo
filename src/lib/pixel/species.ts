import type { AnimationState, PetExpression, SpeciesDefinition, SpeciesId } from './types';
import { BEE_DEFINITION } from './species/bee';
import { CAT_DEFINITION } from './species/cat';
import { DOG_DEFINITION } from './species/dog';
import { FOX_DEFINITION } from './species/fox';
import { FROG_DEFINITION } from './species/frog';

export const SPECIES: Record<SpeciesId, SpeciesDefinition> = {
  dog: DOG_DEFINITION,
  cat: CAT_DEFINITION,
  fox: FOX_DEFINITION,
  frog: FROG_DEFINITION,
  bee: BEE_DEFINITION
};

export const SPECIES_LIST: SpeciesDefinition[] = [
  SPECIES.dog,
  SPECIES.cat,
  SPECIES.fox,
  SPECIES.frog,
  SPECIES.bee
];

export const REQUIRED_EXPRESSIONS: PetExpression[] = [
  'idle1',
  'idle2',
  'happy',
  'sleep',
  'sad',
  'eat',
  'play',
  'shy',
  'excited'
];

export const REQUIRED_ANIMATIONS: AnimationState[] = [
  'idle',
  'walk',
  'happy',
  'eat',
  'sleep',
  'play',
  'dance',
  'bath',
  'sad',
  'shy',
  'excited'
];
