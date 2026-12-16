import { describe, expect, it } from 'bun:test';
import { FOODS, PALETTES, SCENES, WARDROBE_ITEMS } from '../data/catalog';
import { SPECIES_PERSONALITY } from '../data/personalities';
import { getShopItemState, sortShopItems } from '../data/shopSort';
import { ITEM_COLOR_MAP, PET_TOKENS } from './renderer';
import { REQUIRED_ANIMATIONS, REQUIRED_EXPRESSIONS, SPECIES, SPECIES_LIST } from './species';
import { PIXEL_ICONS } from './icons';

describe('pixel sprites & catalog integrity', () => {
  it('defines all 5 species with 24x24 grids and valid tokens for every expression and multi-frame animation', () => {
    expect(SPECIES_LIST.map((s) => s.id)).toEqual(['dog', 'cat', 'fox', 'frog', 'bee']);
    expect(REQUIRED_EXPRESSIONS).toEqual([
      'idle1',
      'idle2',
      'happy',
      'sleep',
      'sad',
      'eat',
      'play',
      'shy',
      'excited'
    ]);
    expect(REQUIRED_ANIMATIONS).toEqual([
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
    ]);

    for (const sp of SPECIES_LIST) {
      for (const expr of REQUIRED_EXPRESSIONS) {
        const grid = sp.frames[expr];
        expect(grid.length).toBe(24);
        for (const row of grid) {
          expect(row.length).toBe(24);
          for (const ch of row) {
            expect(PET_TOKENS.has(ch)).toBe(true);
          }
        }
      }

      for (const animState of REQUIRED_ANIMATIONS) {
        const clip = sp.animations[animState];
        expect(clip).toBeDefined();
        expect(clip.fps).toBeGreaterThan(0);
        expect(clip.frames.length).toBeGreaterThanOrEqual(2);
        for (const frame of clip.frames) {
          expect(frame.grid.length).toBe(24);
          for (const row of frame.grid) {
            expect(row.length).toBe(24);
            for (const ch of row) {
              expect(PET_TOKENS.has(ch)).toBe(true);
            }
          }
        }
      }

      expect(PALETTES.some((p) => p.id === sp.defaultPaletteId)).toBe(true);
    }
  });

  it('defines wardrobe overlays with 24x24 grids, valid item tokens, and unique IDs', () => {
    const seenIds = new Set<string>();
    const validTokens = new Set(['.', ...Object.keys(ITEM_COLOR_MAP)]);

    expect(WARDROBE_ITEMS.length).toBe(34);
    for (const item of WARDROBE_ITEMS) {
      expect(seenIds.has(item.id)).toBe(false);
      seenIds.add(item.id);
      expect(item.grid.length).toBe(24);
      for (const row of item.grid) {
        expect(row.length).toBe(24);
        for (const ch of row) {
          expect(validTokens.has(ch)).toBe(true);
        }
      }
    }
  });

  it('defines 12x12 mini pixel icons with valid tokens', () => {
    const validTokens = new Set(['.', ...Object.keys(ITEM_COLOR_MAP)]);
    for (const [name, grid] of Object.entries(PIXEL_ICONS)) {
      expect(grid.length).toBe(12);
      for (const row of grid) {
        expect(row.length).toBe(12);
        for (const ch of row) {
          if (!validTokens.has(ch)) {
            throw new Error(`Invalid token "${ch}" in icon "${name}"`);
          }
        }
      }
    }
  });

  it('includes expanded palettes, scenes, foods, and valid species personalities', () => {
    expect(FOODS.some((f) => f.price === 0)).toBe(true);
    expect(FOODS.length).toBe(8);
    expect(PALETTES.length).toBe(14);
    expect(SCENES.length).toBe(8);

    const palIds = new Set(PALETTES.map((p) => p.id));
    expect(palIds.size).toBe(PALETTES.length);

    const sceneIds = new Set(SCENES.map((s) => s.id));
    expect(sceneIds.size).toBe(SCENES.length);
    expect(SPECIES.dog.name).toBe('Cachorro');

    const foodIds = new Set(FOODS.map((f) => f.id));
    for (const sp of SPECIES_LIST) {
      const p = SPECIES_PERSONALITY[sp.id];
      expect(p).toBeDefined();
      expect(foodIds.has(p.favoriteFoodId)).toBe(true);
      expect(p.greetings.length).toBeGreaterThan(0);
      expect(p.conversations.length).toBeGreaterThan(0);
      expect(p.adventures.length).toBeGreaterThan(0);
      expect(p.moodLines.happy.length).toBeGreaterThan(0);
      expect(p.moodLines.sleeping.length).toBeGreaterThan(0);
    }
  });

  it('sorts shop items into affordable -> unaffordable -> owned -> locked (bottom) by level and price', () => {
    const sample = [
      { id: 'locked-lv4', name: 'Coroa', price: 90, unlockLevel: 4 },
      { id: 'owned-lv1', name: 'Boné', price: 20, unlockLevel: 1 },
      { id: 'short-lv2', name: 'Capa', price: 60, unlockLevel: 2 },
      { id: 'buy-lv2', name: 'Gorro', price: 35, unlockLevel: 2 },
      { id: 'buy-lv1', name: 'Laço', price: 25, unlockLevel: 1 },
      { id: 'locked-lv3', name: 'Mago', price: 50, unlockLevel: 3 }
    ];

    expect(getShopItemState(sample[0], 2, 40, ['owned-lv1'])).toBe('locked');
    expect(getShopItemState(sample[1], 2, 40, ['owned-lv1'])).toBe('owned');
    expect(getShopItemState(sample[2], 2, 40, ['owned-lv1'])).toBe('unaffordable');
    expect(getShopItemState(sample[3], 2, 40, ['owned-lv1'])).toBe('affordable');

    const sorted = sortShopItems(sample, {
      level: 2,
      coins: 40,
      ownedIds: ['owned-lv1']
    });
    expect(sorted.map((i) => i.id)).toEqual([
      'buy-lv1',
      'buy-lv2',
      'short-lv2',
      'owned-lv1',
      'locked-lv3',
      'locked-lv4'
    ]);

    const onlyNew = sortShopItems(sample, {
      level: 2,
      coins: 40,
      ownedIds: ['owned-lv1'],
      hideOwned: true
    });
    expect(onlyNew.map((i) => i.id)).toEqual([
      'buy-lv1',
      'buy-lv2',
      'short-lv2',
      'locked-lv3',
      'locked-lv4'
    ]);
  });
});
