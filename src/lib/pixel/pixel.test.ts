import { describe, expect, it } from 'bun:test';
import { FOODS, PALETTES, SCENES, WARDROBE_ITEMS } from '../data/catalog';
import { ITEM_COLOR_MAP, PET_TOKENS } from './renderer';
import { REQUIRED_EXPRESSIONS, SPECIES, SPECIES_LIST } from './species';
import { PIXEL_ICONS } from './icons';

describe('pixel sprites & catalog integrity', () => {
  it('defines all 5 species with 24x24 grids and valid tokens for every expression', () => {
    expect(SPECIES_LIST.map((s) => s.id)).toEqual(['dog', 'cat', 'fox', 'frog', 'bee']);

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
      expect(PALETTES.some((p) => p.id === sp.defaultPaletteId)).toBe(true);
    }
  });

  it('defines wardrobe overlays with 24x24 grids, valid item tokens, and unique IDs', () => {
    const seenIds = new Set<string>();
    const validTokens = new Set(['.', ...Object.keys(ITEM_COLOR_MAP)]);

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

  it('includes free basic food to prevent economic soft-lock and unique palette/scene IDs', () => {
    expect(FOODS.some((f) => f.price === 0)).toBe(true);

    const palIds = new Set(PALETTES.map((p) => p.id));
    expect(palIds.size).toBe(PALETTES.length);

    const sceneIds = new Set(SCENES.map((s) => s.id));
    expect(sceneIds.size).toBe(SCENES.length);
    expect(SPECIES.dog.name).toBe('Cachorro');
  });
});
