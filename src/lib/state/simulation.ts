import type { MinigameId, SpeciesId, WardrobeSlot } from '../pixel/types';
import { getPaletteById, getSceneById, getWardrobeItemById, PALETTES, SCENES, WARDROBE_ITEMS } from '../data/catalog';
import { SPECIES } from '../pixel/species';

export const MINIGAME_UNLOCK_LEVELS: Record<MinigameId, number> = {
  catch: 1,
  rps: 1,
  memory: 1,
  runner: 2,
  whack: 2,
  simon: 3,
  cups: 3,
  snake: 4
};

export type PetMood = 'sleeping' | 'sad' | 'hungry' | 'dirty' | 'tired' | 'happy' | 'ecstatic';

export interface PetStats {
  hunger: number;    // 0..100 (100 = satisfeito)
  happiness: number; // 0..100 (100 = radiante)
  energy: number;    // 0..100 (100 = descansado)
  hygiene: number;   // 0..100 (100 = limpinho)
}

export interface EquippedLoadout {
  hat: string | null;
  face: string | null;
  body: string | null;
  extra: string | null;
}

export interface PetState {
  name: string;
  species: SpeciesId;
  paletteId: string;
  sceneId: string;
  equipped: EquippedLoadout;
  stats: PetStats;
  poopCount: number;
  poopProgressHours: number;
  isSleeping: boolean;
  level: number;
  xp: number;
  coins: number;
  adoptedAt: number;
  lastTickAt: number;
}

export interface UnlockedState {
  wardrobe: string[];
  palettes: string[];
  scenes: string[];
}

export interface SettingsState {
  soundEnabled: boolean;
  hapticsEnabled: boolean;
}

export interface SaveData {
  version: 1;
  pet: PetState | null;
  unlocked: UnlockedState;
  settings: SettingsState;
  highScores: Partial<Record<MinigameId, number>>;
}

export const SAVE_STORAGE_KEY = 'amigo_save_v1';
export const MAX_POOP = 3;
export const POOP_INTERVAL_HOURS = 3.5;

export function clampStat(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, value));
}

export function xpForNextLevel(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  return 50 + (safeLevel - 1) * 40;
}

export function createInitialUnlocked(defaultPaletteId: string): UnlockedState {
  return {
    wardrobe: [],
    palettes: Array.from(new Set(['caramelo', 'creme', 'raposa', 'menta', 'mel', defaultPaletteId])),
    scenes: ['quarto-cozy']
  };
}

export function createDefaultSave(): SaveData {
  return {
    version: 1,
    pet: null,
    unlocked: createInitialUnlocked('caramelo'),
    settings: {
      soundEnabled: true,
      hapticsEnabled: true
    },
    highScores: {}
  };
}

export function createNewPet(species: SpeciesId, name: string, now = Date.now()): PetState {
  const def = SPECIES[species];
  const cleanName = name.trim().slice(0, 14) || def.name;
  return {
    name: cleanName,
    species,
    paletteId: def.defaultPaletteId,
    sceneId: 'quarto-cozy',
    equipped: {
      hat: null,
      face: null,
      body: null,
      extra: null
    },
    stats: {
      hunger: 85,
      happiness: 85,
      energy: 90,
      hygiene: 90
    },
    poopCount: 0,
    poopProgressHours: 0,
    isSleeping: false,
    level: 1,
    xp: 0,
    coins: 20,
    adoptedAt: now,
    lastTickAt: now
  };
}

export function applyTimeElapsed(pet: PetState, elapsedMs: number): PetState {
  if (elapsedMs <= 0) return pet;

  // Cap single offline jump at 48 hours to stay cozy and predictable
  const hours = Math.min(48, elapsedMs / (1000 * 60 * 60));

  const hungerRate = pet.isSleeping ? -2.5 : -7;
  const happinessRate = pet.isSleeping ? -1.5 : -5;
  const energyRate = pet.isSleeping ? 28 : -6;
  const poopPenalty = pet.poopCount * 1.5;
  const hygieneRate = pet.isSleeping ? -1.5 : -(4 + poopPenalty);

  let poopCount = pet.poopCount;
  let poopProgressHours = pet.poopProgressHours;

  if (!pet.isSleeping && poopCount < MAX_POOP) {
    poopProgressHours += hours;
    while (poopProgressHours >= POOP_INTERVAL_HOURS && poopCount < MAX_POOP) {
      poopProgressHours -= POOP_INTERVAL_HOURS;
      poopCount += 1;
    }
    if (poopCount >= MAX_POOP) {
      poopProgressHours = 0;
    }
  }

  return {
    ...pet,
    stats: {
      hunger: clampStat(pet.stats.hunger + hungerRate * hours),
      happiness: clampStat(pet.stats.happiness + happinessRate * hours),
      energy: clampStat(pet.stats.energy + energyRate * hours),
      hygiene: clampStat(pet.stats.hygiene + hygieneRate * hours)
    },
    poopCount,
    poopProgressHours,
    lastTickAt: pet.lastTickAt + elapsedMs
  };
}

export function computeMood(pet: PetState): PetMood {
  if (pet.isSleeping) return 'sleeping';
  const { hunger, happiness, energy, hygiene } = pet.stats;

  if (hunger <= 20 && happiness <= 25) return 'sad';
  if (hunger <= 28) return 'hungry';
  if (hygiene <= 28 || pet.poopCount >= 2) return 'dirty';
  if (energy <= 22) return 'tired';
  if (happiness <= 30) return 'sad';
  if (hunger >= 80 && happiness >= 80 && energy >= 70 && hygiene >= 75 && pet.poopCount === 0) {
    return 'ecstatic';
  }
  return 'happy';
}

export interface XpGrantResult {
  pet: PetState;
  levelsGained: number;
  bonusCoins: number;
}

export function grantXp(pet: PetState, amount: number): XpGrantResult {
  if (amount <= 0) {
    return { pet, levelsGained: 0, bonusCoins: 0 };
  }

  let level = pet.level;
  let xp = pet.xp + Math.round(amount);
  let levelsGained = 0;
  let bonusCoins = 0;

  while (xp >= xpForNextLevel(level)) {
    xp -= xpForNextLevel(level);
    level += 1;
    levelsGained += 1;
    bonusCoins += 15 + level * 5;
  }

  return {
    pet: {
      ...pet,
      level,
      xp,
      coins: pet.coins + bonusCoins
    },
    levelsGained,
    bonusCoins
  };
}

const VALID_SPECIES = new Set<SpeciesId>(['dog', 'cat', 'fox', 'frog', 'bee']);
const VALID_PALETTES = new Set(PALETTES.map((p) => p.id));
const VALID_SCENES = new Set(SCENES.map((s) => s.id));
const VALID_WARDROBE = new Set(WARDROBE_ITEMS.map((w) => w.id));
const VALID_MINIGAMES = new Set<MinigameId>(['catch', 'rps', 'memory', 'runner', 'whack', 'simon', 'cups', 'snake']);

function isRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function asFiniteNumber(val: unknown, fallback: number): number {
  return typeof val === 'number' && Number.isFinite(val) ? val : fallback;
}

function validateEquippedSlot(rawId: unknown, slot: WardrobeSlot, unlockedSet: Set<string>): string | null {
  if (typeof rawId !== 'string') return null;
  const item = getWardrobeItemById(rawId);
  if (!item || item.slot !== slot) return null;
  if (!unlockedSet.has(rawId)) return null;
  return rawId;
}

export function validateSaveData(raw: unknown): SaveData | null {
  if (!isRecord(raw)) return null;
  if (raw.version !== 1) return null;

  const rawUnlocked = isRecord(raw.unlocked) ? raw.unlocked : {};
  const wardrobe = Array.isArray(rawUnlocked.wardrobe)
    ? Array.from(
        new Set(
          rawUnlocked.wardrobe.filter((id): id is string => typeof id === 'string' && VALID_WARDROBE.has(id))
        )
      )
    : [];

  const basePalettes = ['caramelo', 'creme', 'raposa', 'menta', 'mel'];
  const palettes = Array.isArray(rawUnlocked.palettes)
    ? Array.from(
        new Set([
          ...basePalettes,
          ...rawUnlocked.palettes.filter((id): id is string => typeof id === 'string' && VALID_PALETTES.has(id))
        ])
      )
    : basePalettes;

  const scenes = Array.isArray(rawUnlocked.scenes)
    ? Array.from(
        new Set([
          'quarto-cozy',
          ...rawUnlocked.scenes.filter((id): id is string => typeof id === 'string' && VALID_SCENES.has(id))
        ])
      )
    : ['quarto-cozy'];

  const rawSettings = isRecord(raw.settings) ? raw.settings : {};
  const settings: SettingsState = {
    soundEnabled: typeof rawSettings.soundEnabled === 'boolean' ? rawSettings.soundEnabled : true,
    hapticsEnabled: typeof rawSettings.hapticsEnabled === 'boolean' ? rawSettings.hapticsEnabled : true
  };

  let pet: PetState | null = null;
  if (raw.pet !== null) {
    if (!isRecord(raw.pet)) return null;
    if (typeof raw.pet.species !== 'string' || !VALID_SPECIES.has(raw.pet.species as SpeciesId)) {
      return null;
    }

    const species = raw.pet.species as SpeciesId;
    const rawName = typeof raw.pet.name === 'string' ? raw.pet.name.trim().slice(0, 14) : '';
    const name = rawName || SPECIES[species].name;

    const paletteId =
      typeof raw.pet.paletteId === 'string' && palettes.includes(raw.pet.paletteId)
        ? getPaletteById(raw.pet.paletteId).id
        : SPECIES[species].defaultPaletteId;

    const sceneId =
      typeof raw.pet.sceneId === 'string' && scenes.includes(raw.pet.sceneId)
        ? getSceneById(raw.pet.sceneId).id
        : 'quarto-cozy';

    const unlockedWardrobeSet = new Set(wardrobe);
    const rawEq = isRecord(raw.pet.equipped) ? raw.pet.equipped : {};
    const equipped: EquippedLoadout = {
      hat: validateEquippedSlot(rawEq.hat, 'hat', unlockedWardrobeSet),
      face: validateEquippedSlot(rawEq.face, 'face', unlockedWardrobeSet),
      body: validateEquippedSlot(rawEq.body, 'body', unlockedWardrobeSet),
      extra: validateEquippedSlot(rawEq.extra, 'extra', unlockedWardrobeSet)
    };

    const rawStats = isRecord(raw.pet.stats) ? raw.pet.stats : {};
    const stats: PetStats = {
      hunger: clampStat(asFiniteNumber(rawStats.hunger, 80)),
      happiness: clampStat(asFiniteNumber(rawStats.happiness, 80)),
      energy: clampStat(asFiniteNumber(rawStats.energy, 80)),
      hygiene: clampStat(asFiniteNumber(rawStats.hygiene, 80))
    };

    const now = Date.now();
    pet = {
      name,
      species,
      paletteId,
      sceneId,
      equipped,
      stats,
      poopCount: Math.max(0, Math.min(MAX_POOP, Math.floor(asFiniteNumber(raw.pet.poopCount, 0)))),
      poopProgressHours: Math.max(0, asFiniteNumber(raw.pet.poopProgressHours, 0)),
      isSleeping: typeof raw.pet.isSleeping === 'boolean' ? raw.pet.isSleeping : false,
      level: Math.max(1, Math.floor(asFiniteNumber(raw.pet.level, 1))),
      xp: Math.max(0, Math.floor(asFiniteNumber(raw.pet.xp, 0))),
      coins: Math.max(0, Math.floor(asFiniteNumber(raw.pet.coins, 0))),
      adoptedAt: asFiniteNumber(raw.pet.adoptedAt, now),
      lastTickAt: asFiniteNumber(raw.pet.lastTickAt, now)
    };
  }

  const highScores: Partial<Record<MinigameId, number>> = {};
  if (isRecord(raw.highScores)) {
    for (const [key, val] of Object.entries(raw.highScores)) {
      if (VALID_MINIGAMES.has(key as MinigameId) && typeof val === 'number' && Number.isFinite(val) && val >= 0) {
        highScores[key as MinigameId] = Math.floor(val);
      }
    }
  }

  return {
    version: 1,
    pet,
    unlocked: {
      wardrobe,
      palettes,
      scenes
    },
    settings,
    highScores
  };
}
