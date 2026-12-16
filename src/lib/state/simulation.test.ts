import { describe, expect, it } from 'bun:test';
import {
  applyTimeElapsed,
  computeMood,
  createDefaultSave,
  createNewPet,
  grantXp,
  MAX_POOP,
  MINIGAME_UNLOCK_LEVELS,
  validateSaveData,
  xpForNextLevel
} from './simulation';

describe('cozy simulation rules', () => {
  it('decays stats while awake, clamps to 0..100, and caps poops at MAX_POOP', () => {
    const pet = createNewPet('cat', 'Mochi', 1_000_000);
    const after12h = applyTimeElapsed(pet, 12 * 60 * 60 * 1000);

    expect(after12h.stats.hunger).toBeGreaterThanOrEqual(0);
    expect(after12h.stats.hunger).toBeLessThan(pet.stats.hunger);
    expect(after12h.stats.energy).toBeLessThan(pet.stats.energy);
    expect(after12h.poopCount).toBe(MAX_POOP);

    const after48h = applyTimeElapsed(pet, 48 * 60 * 60 * 1000);
    expect(after48h.stats.hunger).toBe(0);
    expect(after48h.stats.happiness).toBe(0);
    expect(after48h.stats.energy).toBe(0);
    expect(after48h.stats.hygiene).toBe(0);
    expect(after48h.poopCount).toBe(MAX_POOP);
  });

  it('recovers energy when sleeping and avoids generating new poops', () => {
    const base = createNewPet('frog', 'Caco', 1_000_000);
    const tiredSleeping = {
      ...base,
      isSleeping: true,
      stats: { ...base.stats, energy: 20 }
    };

    const after2h = applyTimeElapsed(tiredSleeping, 2 * 60 * 60 * 1000);
    expect(after2h.stats.energy).toBeCloseTo(76, 2);
    expect(after2h.poopCount).toBe(0);
  });

  it('computes mood accurately from pet state', () => {
    const pet = createNewPet('fox', 'Canela');
    expect(computeMood(pet)).toBe('ecstatic');

    expect(computeMood({ ...pet, isSleeping: true })).toBe('sleeping');
    expect(computeMood({ ...pet, stats: { ...pet.stats, hunger: 15, happiness: 20 } })).toBe('sad');
    expect(computeMood({ ...pet, stats: { ...pet.stats, hunger: 25, happiness: 60 } })).toBe('hungry');
    expect(computeMood({ ...pet, stats: { ...pet.stats, hygiene: 20 } })).toBe('dirty');
    expect(computeMood({ ...pet, stats: { ...pet.stats, energy: 15 } })).toBe('tired');
  });

  it('handles single and multi-level-up XP grants with coin bonuses', () => {
    const pet = createNewPet('bee', 'Mel');
    const needed1 = xpForNextLevel(1);
    const needed2 = xpForNextLevel(2);

    const res = grantXp(pet, needed1 + needed2 + 5);
    expect(res.levelsGained).toBe(2);
    expect(res.pet.level).toBe(3);
    expect(res.pet.xp).toBe(5);
    expect(res.bonusCoins).toBeGreaterThan(0);
    expect(res.pet.coins).toBe(pet.coins + res.bonusCoins);
  });

  it('validates valid save payloads and rejects malformed imports', () => {
    const save = createDefaultSave();
    save.pet = createNewPet('dog', 'Pipoca', 123456);
    save.unlocked.wardrobe = ['hat-cap'];
    save.pet.equipped.hat = 'hat-cap';

    const validated = validateSaveData(JSON.parse(JSON.stringify(save)));
    expect(validated).not.toBeNull();
    expect(validated?.pet?.name).toBe('Pipoca');
    expect(validated?.pet?.equipped.hat).toBe('hat-cap');

    // Unequips items not present in unlocked list
    const tampered = JSON.parse(JSON.stringify(save));
    tampered.unlocked.wardrobe = [];
    const sanitized = validateSaveData(tampered);
    expect(sanitized?.pet?.equipped.hat).toBeNull();

    // Rejects invalid payloads
    expect(validateSaveData(null)).toBeNull();
    expect(validateSaveData({ version: 99 })).toBeNull();
    expect(validateSaveData({ version: 1, pet: { species: 'dragon' } })).toBeNull();
  });

  it('keeps backwards compatibility with v1 saves without highScores and sanitizes highScores', () => {
    const legacySave = {
      version: 1,
      pet: createNewPet('cat', 'Mochi', 1000),
      unlocked: { wardrobe: [], palettes: ['creme'], scenes: ['quarto-cozy'] },
      settings: { soundEnabled: true, hapticsEnabled: true }
    };

    const migrated = validateSaveData(legacySave);
    expect(migrated).not.toBeNull();
    expect(migrated?.highScores).toEqual({});

    const withScores = validateSaveData({
      ...legacySave,
      highScores: {
        catch: 42.9,
        snake: 80,
        invalidGame: 999,
        rps: -10,
        cups: 'bad'
      }
    });
    expect(withScores?.highScores).toEqual({
      catch: 42,
      snake: 80
    });

    expect(Object.keys(MINIGAME_UNLOCK_LEVELS)).toEqual([
      'catch',
      'rps',
      'memory',
      'runner',
      'whack',
      'simon',
      'cups',
      'snake'
    ]);
  });
});
