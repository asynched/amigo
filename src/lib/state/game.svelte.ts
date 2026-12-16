import {
  getFoodById,
  getPaletteById,
  getSceneById,
  getWardrobeItemById
} from '../data/catalog';
import { SPECIES_PERSONALITY, type ConversationDef } from '../data/personalities';
import { playPetVoice, playSfx, triggerHaptic } from '../audio/sfx';
import type { PixelIconId } from '../pixel/icons';
import type { MinigameId, PetExpression, SpeciesId, WardrobeSlot } from '../pixel/types';
import { SPECIES } from '../pixel/species';
import {
  applyTimeElapsed,
  clampStat,
  computeMood,
  createDefaultSave,
  createInitialUnlocked,
  createNewPet,
  grantXp,
  SAVE_STORAGE_KEY,
  validateSaveData,
  xpForNextLevel,
  type PetMood,
  type SaveData
} from './simulation';

export type TabId = 'home' | 'games' | 'closet' | 'shop';

export type ParticleType =
  | 'heart'
  | 'sparkle'
  | 'bubble'
  | 'food'
  | 'zzz'
  | 'coin'
  | 'note'
  | 'drop'
  | 'ball';

export type ActionAnimType =
  | 'none'
  | 'eat'
  | 'pet'
  | 'bath'
  | 'play'
  | 'dance'
  | 'explore-out'
  | 'explore-in'
  | 'camera';

export interface FloatingParticle {
  id: number;
  type: ParticleType;
  x: number;
  y: number;
}

export interface ToastMessage {
  id: number;
  text: string;
  tone: 'info' | 'success' | 'level' | 'warn';
}

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

function loadInitialSave(): SaveData {
  if (typeof window === 'undefined') return createDefaultSave();
  try {
    const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw);
    return validateSaveData(parsed) ?? createDefaultSave();
  } catch {
    return createDefaultSave();
  }
}

class GameStore {
  save = $state<SaveData>(loadInitialSave());
  activeTab = $state<TabId>('home');
  activeMinigame = $state<MinigameId | null>(null);
  transientExpression = $state<PetExpression | null>(null);
  activeActionAnim = $state<ActionAnimType>('none');
  activeFoodIcon = $state<PixelIconId | null>(null);
  activeConversation = $state<ConversationDef | null>(null);
  exploreCooldownUntil = $state(0);
  danceCooldownUntil = $state(0);
  playCooldownUntil = $state(0);
  chatCooldownUntil = $state(0);
  cameraFlash = $state(false);
  particles = $state<FloatingParticle[]>([]);
  toasts = $state<ToastMessage[]>([]);
  speechBubble = $state<string | null>(null);
  installPrompt = $state<BeforeInstallPromptEvent | null>(null);
  settingsOpen = $state(false);

  private transientTimer: ReturnType<typeof setTimeout> | null = null;
  private speechTimer: ReturnType<typeof setTimeout> | null = null;
  private actionTimer: ReturnType<typeof setTimeout> | null = null;
  private stepTimers: ReturnType<typeof setTimeout>[] = [];
  private flashTimer: ReturnType<typeof setTimeout> | null = null;
  private lastPetRewardAt = 0;
  private nextId = 1;

  pet = $derived(this.save.pet);
  unlocked = $derived(this.save.unlocked);
  settings = $derived(this.save.settings);

  mood = $derived<PetMood>(this.save.pet ? computeMood(this.save.pet) : 'happy');
  xpNeeded = $derived(this.save.pet ? xpForNextLevel(this.save.pet.level) : 50);

  constructor() {
    if (typeof window !== 'undefined' && this.save.pet) {
      this.tick();
    }
  }

  private persist(): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(this.save));
    } catch {
      // Ignore storage quota errors
    }
  }

  pushToast(text: string, tone: ToastMessage['tone'] = 'info'): void {
    const id = this.nextId++;
    this.toasts = [...this.toasts.slice(-2), { id, text, tone }];
    setTimeout(() => {
      this.toasts = this.toasts.filter((t) => t.id !== id);
    }, 2800);
  }

  showSpeech(text: string, duration = 2600): void {
    this.speechBubble = text;
    if (this.speechTimer) clearTimeout(this.speechTimer);
    this.speechTimer = setTimeout(() => {
      this.speechBubble = null;
    }, duration);
  }

  private triggerExpression(expr: PetExpression, duration = 1300): void {
    this.transientExpression = expr;
    if (this.transientTimer) clearTimeout(this.transientTimer);
    this.transientTimer = setTimeout(() => {
      this.transientExpression = null;
    }, duration);
  }

  private clearActionSequence(): void {
    if (this.actionTimer) {
      clearTimeout(this.actionTimer);
      this.actionTimer = null;
    }
    for (const t of this.stepTimers) {
      clearTimeout(t);
    }
    this.stepTimers = [];
    this.activeFoodIcon = null;
  }

  private triggerActionAnim(anim: ActionAnimType, durationMs: number): void {
    this.clearActionSequence();
    this.activeActionAnim = anim;
    this.actionTimer = setTimeout(() => {
      this.activeActionAnim = 'none';
      this.activeFoodIcon = null;
      this.actionTimer = null;
    }, durationMs);
  }

  private scheduleStep(fn: () => void, delayMs: number): void {
    const id = setTimeout(fn, delayMs);
    this.stepTimers.push(id);
  }

  spawnParticles(type: ParticleType, count = 4): void {
    const created: FloatingParticle[] = [];
    for (let i = 0; i < count; i++) {
      created.push({
        id: this.nextId++,
        type,
        x: 24 + Math.random() * 52,
        y: 25 + Math.random() * 35
      });
    }
    this.particles = [...this.particles, ...created];
    const ids = new Set(created.map((p) => p.id));
    setTimeout(() => {
      this.particles = this.particles.filter((p) => !ids.has(p.id));
    }, 1100);
  }

  private applyXp(amount: number): void {
    if (!this.save.pet || amount <= 0) return;
    const res = grantXp(this.save.pet, amount);
    this.save.pet = res.pet;
    if (res.levelsGained > 0) {
      playSfx('levelUp', this.save.settings.soundEnabled);
      triggerHaptic([30, 40, 60], this.save.settings.hapticsEnabled);
      this.spawnParticles('sparkle', 6);
      this.pushToast(
        `Nível ${res.pet.level}! +${res.bonusCoins} moedas bônus!`,
        'level'
      );
      this.showSpeech(`Subi para o nível ${res.pet.level}!`, 3200);
    }
  }

  tick(): void {
    if (!this.save.pet) return;
    const now = Date.now();
    const elapsed = now - this.save.pet.lastTickAt;
    if (elapsed < 1000) return;

    this.save.pet = applyTimeElapsed(this.save.pet, elapsed);
    this.save.pet.lastTickAt = now;
    this.persist();
  }

  adoptPet(species: SpeciesId, name: string): void {
    const pet = createNewPet(species, name);
    this.save = {
      ...this.save,
      pet,
      unlocked: createInitialUnlocked(pet.paletteId)
    };
    this.activeTab = 'home';
    playSfx('win', this.save.settings.soundEnabled);
    playPetVoice(species, 'greet', this.save.settings.soundEnabled);
    triggerHaptic([25, 30, 25], this.save.settings.hapticsEnabled);
    this.persist();
    this.showSpeech(`Oi! Eu sou ${pet.name}!`, 3000);
  }

  feed(foodId: string): boolean {
    if (!this.save.pet) return false;
    if (this.save.pet.isSleeping) {
      this.showSpeech('Zzz... acorde-me antes de comer!');
      playSfx('click', this.save.settings.soundEnabled);
      return false;
    }

    const food = getFoodById(foodId);
    if (this.save.pet.coins < food.price) {
      this.pushToast('Moedas insuficientes! Ração básica é grátis.', 'warn');
      playSfx('locked', this.save.settings.soundEnabled);
      return false;
    }

    const personality = SPECIES_PERSONALITY[this.save.pet.species];
    const isFavorite = personality.favoriteFoodId === food.id;
    const bonusHappiness = isFavorite ? 12 : 0;
    const bonusXp = isFavorite ? 10 : 0;

    this.save.pet = {
      ...this.save.pet,
      coins: this.save.pet.coins - food.price,
      stats: {
        ...this.save.pet.stats,
        hunger: clampStat(this.save.pet.stats.hunger + food.hungerGain),
        happiness: clampStat(this.save.pet.stats.happiness + food.happinessGain + bonusHappiness)
      }
    };

    playSfx(isFavorite ? 'favorite' : 'eat', this.save.settings.soundEnabled);
    if (isFavorite) {
      this.scheduleStep(() => {
        if (this.save.pet) playPetVoice(this.save.pet.species, 'happy', this.save.settings.soundEnabled);
      }, 900);
    }
    triggerHaptic(isFavorite ? [18, 25, 22] : 18, this.save.settings.hapticsEnabled);

    this.triggerActionAnim('eat', isFavorite ? 1850 : 1550);
    this.activeFoodIcon = food.icon;
    this.triggerExpression('eat', 1200);
    this.scheduleStep(() => {
      this.triggerExpression(isFavorite ? 'excited' : 'happy', 900);
    }, 1150);

    if (isFavorite) {
      this.spawnParticles('heart', 4);
      this.spawnParticles('sparkle', 3);
      this.showSpeech(`Minha favorita!! ${food.name}!`, 3000);
    } else {
      this.spawnParticles('food', 4);
      this.showSpeech(`Hmm! ${food.name}!`);
    }

    this.applyXp(food.xpGain + bonusXp);
    this.persist();
    return true;
  }

  petCompanion(): void {
    if (!this.save.pet) return;
    if (this.save.pet.isSleeping) {
      this.spawnParticles('zzz', 2);
      this.showSpeech('Zzz... carinho quentinho...');
      playSfx('pet', this.save.settings.soundEnabled);
      return;
    }

    const now = Date.now();
    const canReward = now - this.lastPetRewardAt >= 4000;

    playSfx('pet', this.save.settings.soundEnabled);
    playPetVoice(
      this.save.pet.species,
      this.mood === 'sad' ? 'sad' : 'happy',
      this.save.settings.soundEnabled
    );
    triggerHaptic(15, this.save.settings.hapticsEnabled);
    this.triggerActionAnim('pet', 1000);
    this.triggerExpression(Math.random() < 0.38 ? 'shy' : 'happy', 1300);
    this.spawnParticles('heart', 5);

    const personality = SPECIES_PERSONALITY[this.save.pet.species];
    const pool =
      this.mood !== 'happy' && Math.random() < 0.45
        ? personality.moodLines[this.mood]
        : personality.greetings;
    this.showSpeech(pool[Math.floor(Math.random() * pool.length)]);

    if (canReward) {
      this.lastPetRewardAt = now;
      this.save.pet = {
        ...this.save.pet,
        coins: this.save.pet.coins + 2,
        stats: {
          ...this.save.pet.stats,
          happiness: clampStat(this.save.pet.stats.happiness + 10)
        }
      };
      this.applyXp(5);
      this.persist();
    }
  }

  giveBath(): void {
    if (!this.save.pet) return;
    if (this.save.pet.isSleeping) {
      this.showSpeech('Zzz... banho só acordado!');
      playSfx('click', this.save.settings.soundEnabled);
      return;
    }

    const hadPoop = this.save.pet.poopCount;
    const neededCleaning = this.save.pet.stats.hygiene < 95 || hadPoop > 0;

    this.save.pet = {
      ...this.save.pet,
      poopCount: 0,
      poopProgressHours: 0,
      stats: {
        ...this.save.pet.stats,
        hygiene: 100,
        happiness: clampStat(this.save.pet.stats.happiness + (neededCleaning ? 8 : 2))
      }
    };

    playSfx('bath', this.save.settings.soundEnabled);
    triggerHaptic([15, 20, 15], this.save.settings.hapticsEnabled);
    this.triggerActionAnim('bath', 1500);
    this.triggerExpression('happy', 1500);
    this.spawnParticles('bubble', 5);
    this.spawnParticles('drop', 3);
    this.showSpeech(neededCleaning ? 'Limpinho e cheiroso!' : 'Bolhas de sabão!');

    if (neededCleaning) {
      this.applyXp(8 + hadPoop * 4);
      if (hadPoop > 0) {
        this.save.pet.coins += hadPoop * 2;
      }
    }
    this.persist();
  }

  cleanPoop(): void {
    if (!this.save.pet || this.save.pet.poopCount <= 0) return;

    this.save.pet = {
      ...this.save.pet,
      poopCount: this.save.pet.poopCount - 1,
      coins: this.save.pet.coins + 3,
      stats: {
        ...this.save.pet.stats,
        hygiene: clampStat(this.save.pet.stats.hygiene + 12)
      }
    };

    playSfx('poopClean', this.save.settings.soundEnabled);
    triggerHaptic(15, this.save.settings.hapticsEnabled);
    this.spawnParticles('sparkle', 4);
    this.showSpeech('Oba, tudo limpo! +3 moedas');
    this.applyXp(4);
    this.persist();
  }

  toggleSleep(): void {
    if (!this.save.pet) return;
    const nextSleep = !this.save.pet.isSleeping;
    this.save.pet = {
      ...this.save.pet,
      isSleeping: nextSleep
    };
    this.transientExpression = null;
    this.clearActionSequence();
    this.activeActionAnim = 'none';
    this.activeConversation = null;
    playSfx(nextSleep ? 'sleep' : 'wake', this.save.settings.soundEnabled);
    triggerHaptic(20, this.save.settings.hapticsEnabled);
    this.spawnParticles(nextSleep ? 'zzz' : 'sparkle', 3);
    this.showSpeech(nextSleep ? 'Boa noite... Zzz' : 'Bom dia! Energia renovada!');
    this.persist();
  }

  playTrick(): void {
    if (!this.save.pet) return;
    if (this.save.pet.isSleeping) {
      this.showSpeech('Zzz... só brinco acordado!');
      playSfx('click', this.save.settings.soundEnabled);
      return;
    }
    if (this.save.pet.stats.energy < 6) {
      this.pushToast('Energia muito baixa para brincar!', 'warn');
      playSfx('locked', this.save.settings.soundEnabled);
      return;
    }

    const personality = SPECIES_PERSONALITY[this.save.pet.species];
    playSfx('play', this.save.settings.soundEnabled);
    playPetVoice(this.save.pet.species, 'play', this.save.settings.soundEnabled);
    triggerHaptic([16, 20], this.save.settings.hapticsEnabled);
    this.triggerActionAnim('play', 1600);
    this.triggerExpression('play', 1600);
    this.spawnParticles('ball', 2);
    this.spawnParticles('sparkle', 3);
    this.showSpeech(personality.trickSpeech);

    const now = Date.now();
    if (now >= this.playCooldownUntil) {
      this.playCooldownUntil = now + 8000;
      this.save.pet = {
        ...this.save.pet,
        stats: {
          ...this.save.pet.stats,
          happiness: clampStat(this.save.pet.stats.happiness + 12),
          energy: clampStat(this.save.pet.stats.energy - 4)
        }
      };
      this.applyXp(8);
      this.persist();
    }
  }

  dance(): void {
    if (!this.save.pet) return;
    if (this.save.pet.isSleeping) {
      this.showSpeech('Zzz... dançando só nos sonhos...');
      playSfx('click', this.save.settings.soundEnabled);
      return;
    }
    if (this.save.pet.stats.energy < 6) {
      this.pushToast('Energia muito baixa para dançar!', 'warn');
      playSfx('locked', this.save.settings.soundEnabled);
      return;
    }

    playSfx('dance', this.save.settings.soundEnabled);
    triggerHaptic([12, 20, 12, 20], this.save.settings.hapticsEnabled);
    this.triggerActionAnim('dance', 2400);
    this.triggerExpression('excited', 600);
    this.scheduleStep(() => this.triggerExpression('happy', 600), 1750);

    this.spawnParticles('note', 4);
    this.scheduleStep(() => this.spawnParticles('note', 4), 850);
    this.showSpeech('Hora do passinho 8-bit!', 2600);

    const now = Date.now();
    if (now >= this.danceCooldownUntil) {
      this.danceCooldownUntil = now + 12000;
      this.save.pet = {
        ...this.save.pet,
        stats: {
          ...this.save.pet.stats,
          happiness: clampStat(this.save.pet.stats.happiness + 14),
          energy: clampStat(this.save.pet.stats.energy - 4)
        }
      };
      this.applyXp(9);
      this.persist();
    }
  }

  openConversation(): void {
    if (!this.save.pet) return;
    if (this.save.pet.isSleeping) {
      this.showSpeech('Zzz... conversamos depois da soneca!');
      playSfx('click', this.save.settings.soundEnabled);
      return;
    }
    const list = SPECIES_PERSONALITY[this.save.pet.species].conversations;
    const picked = list[Math.floor(Math.random() * list.length)];
    this.activeConversation = picked;
    playSfx('chat', this.save.settings.soundEnabled);
  }

  closeConversation(): void {
    this.activeConversation = null;
  }

  answerConversation(optionIndex: number): void {
    if (!this.save.pet || !this.activeConversation) return;
    const opt = this.activeConversation.options[optionIndex];
    if (!opt) return;

    this.activeConversation = null;
    playSfx('chat', this.save.settings.soundEnabled);
    playPetVoice(
      this.save.pet.species,
      opt.expr === 'shy' ? 'greet' : 'happy',
      this.save.settings.soundEnabled
    );
    triggerHaptic(15, this.save.settings.hapticsEnabled);
    this.triggerExpression(opt.expr, 1700);
    this.spawnParticles(opt.expr === 'shy' ? 'heart' : 'sparkle', 4);
    this.showSpeech(opt.reply, 2800);

    const now = Date.now();
    if (now >= this.chatCooldownUntil) {
      this.chatCooldownUntil = now + 10000;
      this.save.pet = {
        ...this.save.pet,
        stats: {
          ...this.save.pet.stats,
          happiness: clampStat(this.save.pet.stats.happiness + opt.happiness)
        }
      };
      this.applyXp(opt.xp);
      this.persist();
    }
  }

  exploreAdventure(): void {
    if (!this.save.pet) return;
    if (this.save.pet.isSleeping) {
      this.showSpeech('Zzz... acorde-me para explorar!');
      playSfx('click', this.save.settings.soundEnabled);
      return;
    }
    if (this.save.pet.stats.energy < 8) {
      this.pushToast('Energia baixa! Descanse antes de explorar.', 'warn');
      playSfx('locked', this.save.settings.soundEnabled);
      return;
    }

    const now = Date.now();
    if (now < this.exploreCooldownUntil) {
      const secs = Math.ceil((this.exploreCooldownUntil - now) / 1000);
      this.pushToast(`Aguarde ${secs}s para explorar de novo!`, 'info');
      playSfx('locked', this.save.settings.soundEnabled);
      return;
    }

    this.exploreCooldownUntil = now + 45000;
    this.activeConversation = null;
    playSfx('explore', this.save.settings.soundEnabled);
    triggerHaptic([15, 20], this.save.settings.hapticsEnabled);
    this.triggerActionAnim('explore-out', 3200);
    this.triggerExpression('play', 1400);
    this.spawnParticles('sparkle', 4);
    this.showSpeech('Partiu explorar!', 1500);

    this.scheduleStep(() => {
      if (!this.save.pet) return;
      this.activeActionAnim = 'explore-in';
      const outcomes = SPECIES_PERSONALITY[this.save.pet.species].adventures;
      const outcome = outcomes[Math.floor(Math.random() * outcomes.length)];

      this.save.pet = {
        ...this.save.pet,
        coins: this.save.pet.coins + outcome.coins,
        stats: {
          ...this.save.pet.stats,
          energy: clampStat(this.save.pet.stats.energy - 6),
          happiness: clampStat(this.save.pet.stats.happiness + (outcome.happinessBonus ?? 4)),
          hunger: clampStat(this.save.pet.stats.hunger + (outcome.hungerBonus ?? 0))
        }
      };

      playSfx('coin', this.save.settings.soundEnabled);
      triggerHaptic([20, 25], this.save.settings.hapticsEnabled);
      this.triggerExpression('excited', 1600);
      this.spawnParticles('coin', 4);
      this.spawnParticles('sparkle', 3);
      this.showSpeech(outcome.text, 3400);
      this.pushToast(`+${outcome.coins} moedas da expedição!`, 'success');
      this.applyXp(outcome.xp);
      this.persist();
    }, 1500);
  }

  triggerPhotoFlash(): void {
    playSfx('camera', this.save.settings.soundEnabled);
    triggerHaptic(18, this.save.settings.hapticsEnabled);
    this.cameraFlash = true;
    if (this.flashTimer) clearTimeout(this.flashTimer);
    this.flashTimer = setTimeout(() => {
      this.cameraFlash = false;
    }, 260);
    this.triggerExpression(Math.random() < 0.5 ? 'shy' : 'happy', 1400);
    this.spawnParticles('sparkle', 4);
    this.pushToast('Xis! Cartão Polaroid salvo!', 'success');
  }

  recordMinigameScore(gameId: MinigameId, score: number): boolean {
    const cleanScore = Math.max(0, Math.floor(score));
    const prev = this.save.highScores[gameId] ?? 0;
    if (cleanScore > prev) {
      this.save.highScores = {
        ...this.save.highScores,
        [gameId]: cleanScore
      };
      this.persist();
      return true;
    }
    return false;
  }

  buyItem(kind: 'wardrobe' | 'palette' | 'scene', id: string): boolean {
    if (!this.save.pet) return false;

    let price = 0;
    let unlockLevel = 1;
    let name = '';
    let alreadyOwned = false;

    if (kind === 'wardrobe') {
      const item = getWardrobeItemById(id);
      if (!item) return false;
      price = item.price;
      unlockLevel = item.unlockLevel;
      name = item.name;
      alreadyOwned = this.save.unlocked.wardrobe.includes(id);
    } else if (kind === 'palette') {
      const pal = getPaletteById(id);
      price = pal.price;
      unlockLevel = pal.unlockLevel;
      name = pal.name;
      alreadyOwned = this.save.unlocked.palettes.includes(id);
    } else {
      const scene = getSceneById(id);
      price = scene.price;
      unlockLevel = scene.unlockLevel;
      name = scene.name;
      alreadyOwned = this.save.unlocked.scenes.includes(id);
    }

    if (alreadyOwned) {
      this.pushToast('Você já possui este item!', 'info');
      return false;
    }

    if (this.save.pet.level < unlockLevel) {
      this.pushToast(`Desbloqueia no nível ${unlockLevel}!`, 'warn');
      playSfx('locked', this.save.settings.soundEnabled);
      return false;
    }

    if (this.save.pet.coins < price) {
      this.pushToast(`Faltam ${price - this.save.pet.coins} moedas!`, 'warn');
      playSfx('locked', this.save.settings.soundEnabled);
      return false;
    }

    this.save.pet = {
      ...this.save.pet,
      coins: this.save.pet.coins - price
    };

    if (kind === 'wardrobe') {
      this.save.unlocked = {
        ...this.save.unlocked,
        wardrobe: [...this.save.unlocked.wardrobe, id]
      };
      const item = getWardrobeItemById(id);
      if (item) {
        this.save.pet.equipped = { ...this.save.pet.equipped, [item.slot]: id };
      }
    } else if (kind === 'palette') {
      this.save.unlocked = {
        ...this.save.unlocked,
        palettes: [...this.save.unlocked.palettes, id]
      };
      this.save.pet.paletteId = id;
    } else {
      this.save.unlocked = {
        ...this.save.unlocked,
        scenes: [...this.save.unlocked.scenes, id]
      };
      this.save.pet.sceneId = id;
    }

    playSfx('buy', this.save.settings.soundEnabled);
    triggerHaptic([20, 25], this.save.settings.hapticsEnabled);
    this.pushToast(`${name} comprado e equipado!`, 'success');
    this.persist();
    return true;
  }

  equipItem(slot: WardrobeSlot, id: string | null): void {
    if (!this.save.pet) return;
    if (id !== null && !this.save.unlocked.wardrobe.includes(id)) return;
    this.save.pet = {
      ...this.save.pet,
      equipped: {
        ...this.save.pet.equipped,
        [slot]: id
      }
    };
    playSfx('equip', this.save.settings.soundEnabled);
    triggerHaptic(12, this.save.settings.hapticsEnabled);
    this.persist();
  }

  equipPalette(id: string): void {
    if (!this.save.pet || !this.save.unlocked.palettes.includes(id)) return;
    this.save.pet = { ...this.save.pet, paletteId: id };
    playSfx('equip', this.save.settings.soundEnabled);
    triggerHaptic(12, this.save.settings.hapticsEnabled);
    this.persist();
  }

  equipScene(id: string): void {
    if (!this.save.pet || !this.save.unlocked.scenes.includes(id)) return;
    this.save.pet = { ...this.save.pet, sceneId: id };
    playSfx('equip', this.save.settings.soundEnabled);
    triggerHaptic(12, this.save.settings.hapticsEnabled);
    this.persist();
  }

  applyMinigameReward(reward: {
    coins: number;
    xp: number;
    happiness: number;
    energyCost: number;
    gameId?: MinigameId;
    score?: number;
  }): void {
    if (!this.save.pet) return;
    this.save.pet = {
      ...this.save.pet,
      coins: this.save.pet.coins + Math.max(0, Math.round(reward.coins)),
      stats: {
        ...this.save.pet.stats,
        happiness: clampStat(this.save.pet.stats.happiness + reward.happiness),
        energy: clampStat(this.save.pet.stats.energy - reward.energyCost)
      }
    };

    if (reward.coins > 0) {
      playSfx('win', this.save.settings.soundEnabled);
      this.spawnParticles('coin', 4);
    }
    if (reward.gameId !== undefined && reward.score !== undefined) {
      const isRecord = this.recordMinigameScore(reward.gameId, reward.score);
      if (isRecord && reward.score > 0) {
        this.pushToast(`Novo recorde: ${Math.floor(reward.score)} pts!`, 'level');
      }
    }
    this.applyXp(reward.xp);
    this.persist();
  }

  renamePet(newName: string): void {
    if (!this.save.pet) return;
    const clean = newName.trim().slice(0, 14);
    if (!clean) return;
    this.save.pet = { ...this.save.pet, name: clean };
    playSfx('click', this.save.settings.soundEnabled);
    this.pushToast(`Nome alterado para ${clean}!`, 'success');
    this.persist();
  }

  changeSpecies(species: SpeciesId): void {
    if (!this.save.pet) return;
    this.save.pet = {
      ...this.save.pet,
      species
    };
    playSfx('buy', this.save.settings.soundEnabled);
    this.pushToast(`Espécie alterada para ${SPECIES[species].name}!`, 'success');
    this.persist();
  }

  toggleSound(): void {
    const next = !this.save.settings.soundEnabled;
    this.save.settings = { ...this.save.settings, soundEnabled: next };
    if (next) playSfx('click', true);
    this.persist();
  }

  toggleHaptics(): void {
    const next = !this.save.settings.hapticsEnabled;
    this.save.settings = { ...this.save.settings, hapticsEnabled: next };
    if (next) triggerHaptic(15, true);
    this.persist();
  }

  exportSaveJson(): string {
    return JSON.stringify(this.save, null, 2);
  }

  importSaveJson(rawText: string): boolean {
    try {
      const parsed = JSON.parse(rawText);
      const validated = validateSaveData(parsed);
      if (!validated) {
        this.pushToast('Arquivo de save inválido.', 'warn');
        return false;
      }
      this.save = validated;
      if (this.save.pet) {
        this.save.pet.lastTickAt = Date.now();
      }
      this.persist();
      playSfx('win', this.save.settings.soundEnabled);
      this.pushToast('Save importado com sucesso!', 'success');
      return true;
    } catch {
      this.pushToast('Erro ao ler JSON do save.', 'warn');
      return false;
    }
  }

  resetSave(): void {
    this.clearActionSequence();
    this.activeActionAnim = 'none';
    this.activeConversation = null;
    this.activeMinigame = null;
    this.exploreCooldownUntil = 0;
    this.danceCooldownUntil = 0;
    this.playCooldownUntil = 0;
    this.chatCooldownUntil = 0;
    this.save = createDefaultSave();
    this.activeTab = 'home';
    this.settingsOpen = false;
    this.speechBubble = null;
    this.persist();
    playSfx('click', this.save.settings.soundEnabled);
  }

  setTab(tab: TabId): void {
    this.activeTab = tab;
    if (tab !== 'games') {
      this.activeMinigame = null;
    }
    playSfx('tab', this.save.settings.soundEnabled);
    triggerHaptic(8, this.save.settings.hapticsEnabled);
  }

  async promptInstall(): Promise<void> {
    if (!this.installPrompt) return;
    await this.installPrompt.prompt();
    const choice = await this.installPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      this.installPrompt = null;
      this.pushToast('amigo instalado na sua tela inicial!', 'success');
    }
  }
}

export const game = new GameStore();
