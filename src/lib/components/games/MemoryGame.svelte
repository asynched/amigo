<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { playComboSfx, playPetVoice, playSfx, triggerHaptic } from '../../audio/sfx';
  import type { PixelIconId } from '../../pixel/icons';
  import type { AnimationState } from '../../pixel/types';
  import { game } from '../../state/game.svelte';
  import PetSprite from '../PetSprite.svelte';
  import PixelIcon from '../PixelIcon.svelte';

  interface Props {
    onExit: () => void;
    onReplay: () => void;
  }

  let { onExit, onReplay }: Props = $props();

  interface Card {
    uid: number;
    icon: PixelIconId;
    flipped: boolean;
    matched: boolean;
  }

  const CARD_ICONS: PixelIconId[] = ['apple', 'flower', 'fish', 'crown', 'star', 'heart'];
  const ENERGY_COST = 10;

  let cards = $state<Card[]>([]);
  let selected = $state<number[]>([]);
  let moves = $state(0);
  let streak = $state(0);
  let maxStreak = $state(0);
  let peeking = $state(true);
  let locked = $state(true);
  let finished = $state(false);
  let petAnim = $state<AnimationState>('happy');
  let isNewRecord = $state(false);

  let timers: ReturnType<typeof setTimeout>[] = [];
  let petResetTimer: ReturnType<typeof setTimeout> | null = null;
  let rewardClaimed = false;
  let destroyed = false;

  function schedule(fn: () => void, ms: number) {
    const id = setTimeout(() => {
      if (!destroyed) fn();
    }, ms);
    timers.push(id);
  }

  function clearTimers() {
    for (const id of timers) clearTimeout(id);
    timers = [];
    if (petResetTimer) {
      clearTimeout(petResetTimer);
      petResetTimer = null;
    }
  }

  function flashPet(anim: AnimationState, durationMs = 700) {
    petAnim = anim;
    if (petResetTimer) clearTimeout(petResetTimer);
    petResetTimer = setTimeout(() => {
      if (!destroyed && !finished) {
        petAnim = 'idle';
      }
    }, durationMs);
  }

  function shuffleDeck<T>(items: T[]): T[] {
    const arr = [...items];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  onMount(() => {
    const deck = shuffleDeck([...CARD_ICONS, ...CARD_ICONS]).map((icon, idx) => ({
      uid: idx,
      icon,
      flipped: true,
      matched: false
    }));
    cards = deck;
    peeking = true;
    locked = true;
    petAnim = 'happy';

    schedule(() => {
      cards = cards.map((c) => ({ ...c, flipped: false }));
      peeking = false;
      locked = false;
      petAnim = 'idle';
      playSfx('cardFlip', game.settings.soundEnabled);
    }, 1200);
  });

  onDestroy(() => {
    destroyed = true;
    clearTimers();
  });

  function flipCard(idx: number) {
    if (locked || finished || peeking) return;
    const card = cards[idx];
    if (!card || card.flipped || card.matched) return;

    cards[idx] = { ...card, flipped: true };
    playSfx('cardFlip', game.settings.soundEnabled);

    const nextSelected = [...selected, idx];
    selected = nextSelected;

    if (nextSelected.length === 2) {
      moves += 1;
      const [aIdx, bIdx] = nextSelected;
      const a = cards[aIdx];
      const b = cards[bIdx];

      if (a.icon === b.icon) {
        cards[aIdx] = { ...a, matched: true };
        cards[bIdx] = { ...b, matched: true };
        selected = [];
        streak += 1;
        if (streak > maxStreak) maxStreak = streak;

        playComboSfx(streak, game.settings.soundEnabled);
        triggerHaptic(16, game.settings.hapticsEnabled);
        flashPet(streak >= 2 ? 'excited' : 'happy', 800);

        if (cards.every((c) => c.matched)) {
          finished = true;
          petAnim = 'excited';
          if (game.pet) {
            playPetVoice(game.pet.species, 'happy', game.settings.soundEnabled);
          }
          if (!rewardClaimed) {
            rewardClaimed = true;
            const finalScore = Math.max(10, 120 - moves * 5 + maxStreak * 6);
            const prevBest = game.save.highScores.memory ?? 0;
            isNewRecord = finalScore > prevBest;

            const coins = Math.max(6, Math.min(34, 12 + Math.max(0, 14 - moves) * 2 + maxStreak * 2));
            const xp = Math.max(10, Math.min(32, 14 + Math.max(0, 14 - moves)));
            game.applyMinigameReward({
              coins,
              xp,
              happiness: 15,
              energyCost: ENERGY_COST,
              gameId: 'memory',
              score: finalScore
            });
          }
        }
      } else {
        streak = 0;
        locked = true;
        flashPet('shy', 650);
        schedule(() => {
          cards[aIdx] = { ...cards[aIdx], flipped: false };
          cards[bIdx] = { ...cards[bIdx], flipped: false };
          selected = [];
          locked = false;
          playSfx('cardFlip', game.settings.soundEnabled);
        }, 650);
      }
    }
  }

  let score = $derived(Math.max(10, 120 - moves * 5 + maxStreak * 6));
  let earnedCoins = $derived(
    Math.max(6, Math.min(34, 12 + Math.max(0, 14 - moves) * 2 + maxStreak * 2))
  );
  let earnedXp = $derived(Math.max(10, Math.min(32, 14 + Math.max(0, 14 - moves))));
  let canReplay = $derived((game.pet?.stats.energy ?? 0) >= ENERGY_COST);
</script>

{#if game.pet}
  <div class="memory-game">
    <div class="mem-top pixel-box">
      <div class="top-left">
        <button
          type="button"
          class="pixel-btn mini-back-btn"
          onclick={onExit}
          aria-label="Sair do jogo"
        >
          <PixelIcon name="back" size={14} />
        </button>
        <PetSprite
          species={game.pet.species}
          paletteId={game.pet.paletteId}
          equipped={game.pet.equipped}
          animation={petAnim}
          size={34}
        />
        <span>Memória</span>
      </div>
      <div class="top-stats">
        {#if streak >= 2}
          <span class="combo-tag num-font">x{streak}</span>
        {/if}
        <span class="num-font">Jogadas: {moves}</span>
      </div>
    </div>

    {#if peeking}
      <div class="peek-banner pixel-box-soft">
        <span>Memorize as cartas!</span>
      </div>
    {/if}

    <div class="mem-grid">
      {#each cards as card, idx (card.uid)}
        <button
          type="button"
          class={`mem-card pixel-btn ${card.matched ? 'is-matched' : card.flipped ? 'is-flipped' : ''}`}
          onclick={() => flipCard(idx)}
          aria-label={card.flipped || card.matched ? card.icon : 'Carta virada'}
        >
          {#if card.flipped || card.matched}
            <PixelIcon name={card.icon} size={28} />
          {:else}
            <span class="card-back num-font">?</span>
          {/if}
        </button>
      {/each}
    </div>

    {#if finished}
      <div class="mem-done pixel-box">
        {#if isNewRecord && score > 0}
          <span class="record-badge num-font">★ NOVO RECORDE!</span>
        {/if}
        <strong>{score} pts em {moves} jogadas! (Combo max x{maxStreak})</strong>
        <span>+{earnedCoins} moedas · +{earnedXp} XP · +15 alegria</span>
        <div class="done-actions">
          <button
            type="button"
            class="pixel-btn pixel-btn-primary"
            disabled={!canReplay}
            onclick={onReplay}
          >
            Jogar de novo
          </button>
          <button type="button" class="pixel-btn" onclick={onExit}>
            Voltar
          </button>
        </div>
      </div>
    {/if}
  </div>
{/if}

<style>
  .memory-game {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .mem-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 5px 10px;
    font-weight: 700;
    font-size: 0.86rem;
    gap: 8px;
  }

  .top-left,
  .top-stats {
    display: flex;
    align-items: center;
    gap: 7px;
  }

  .mini-back-btn {
    padding: 4px 7px;
    min-height: 28px;
  }

  .combo-tag {
    padding: 2px 6px;
    background: #fef08a;
    border: 2px solid var(--border);
    font-size: 0.72rem;
  }

  .peek-banner {
    padding: 5px 10px;
    text-align: center;
    font-weight: 700;
    font-size: 0.86rem;
    background: #fef08a;
  }

  .mem-grid {
    flex: 1;
    min-height: 0;
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;
  }

  .mem-card {
    background: #3b2a56;
    color: #fde047;
    min-height: 60px;
  }

  .mem-card.is-flipped {
    background: #ffffff;
  }

  .mem-card.is-matched {
    background: #bbf7d0;
  }

  .card-back {
    font-size: 1.4rem;
  }

  .mem-done {
    padding: 10px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    text-align: center;
  }

  .record-badge {
    padding: 2px 8px;
    background: var(--accent-gold);
    border: 2px solid var(--border);
    font-size: 0.74rem;
    font-weight: 700;
  }

  .done-actions {
    display: flex;
    gap: 8px;
    width: 100%;
    justify-content: center;
    margin-top: 2px;
  }

  .done-actions .pixel-btn {
    flex: 1;
    max-width: 150px;
    padding: 8px 10px;
    font-size: 0.86rem;
  }
</style>
