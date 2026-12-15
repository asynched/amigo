<script lang="ts">
  import { onMount } from 'svelte';
  import { playSfx, triggerHaptic } from '../../audio/sfx';
  import type { PixelIconId } from '../../pixel/icons';
  import { game } from '../../state/game.svelte';
  import PixelIcon from '../PixelIcon.svelte';

  interface Props {
    onExit: () => void;
  }

  let { onExit }: Props = $props();

  interface Card {
    uid: number;
    icon: PixelIconId;
    flipped: boolean;
    matched: boolean;
  }

  const CARD_ICONS: PixelIconId[] = ['apple', 'flower', 'fish', 'crown', 'star', 'heart'];

  let cards = $state<Card[]>([]);
  let selected = $state<number[]>([]);
  let moves = $state(0);
  let locked = $state(false);
  let finished = $state(false);

  onMount(() => {
    const deck = [...CARD_ICONS, ...CARD_ICONS]
      .sort(() => Math.random() - 0.5)
      .map((icon, idx) => ({
        uid: idx,
        icon,
        flipped: false,
        matched: false
      }));
    cards = deck;
  });

  function flipCard(idx: number) {
    if (locked || finished) return;
    const card = cards[idx];
    if (!card || card.flipped || card.matched) return;

    cards[idx] = { ...card, flipped: true };
    playSfx('click', game.settings.soundEnabled);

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
        playSfx('coin', game.settings.soundEnabled);
        triggerHaptic(16, game.settings.hapticsEnabled);

        if (cards.every((c) => c.matched)) {
          finished = true;
          const bonus = Math.max(0, 14 - moves) * 2;
          const coins = 14 + bonus;
          const xp = 16 + Math.floor(bonus / 2);
          game.applyMinigameReward({ coins, xp, happiness: 15, energyCost: 10 });
        }
      } else {
        locked = true;
        setTimeout(() => {
          cards[aIdx] = { ...cards[aIdx], flipped: false };
          cards[bIdx] = { ...cards[bIdx], flipped: false };
          selected = [];
          locked = false;
        }, 650);
      }
    }
  }

  let earnedCoins = $derived(14 + Math.max(0, 14 - moves) * 2);
</script>

<div class="memory-game">
  <div class="mem-top pixel-box">
    <span>Memória Pixel</span>
    <span class="num-font">Jogadas: {moves}</span>
  </div>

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
    <div class="mem-done pixel-box-soft">
      <strong>Parabéns! Você completou em {moves} jogadas!</strong>
      <span>+{earnedCoins} moedas e +15 alegria</span>
      <button type="button" class="pixel-btn pixel-btn-primary" onclick={onExit}>
        Voltar aos jogos
      </button>
    </div>
  {/if}
</div>

<style>
  .memory-game {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .mem-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 8px 12px;
    font-weight: 700;
  }

  .mem-grid {
    flex: 1;
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;
  }

  .mem-card {
    background: #3b2a56;
    color: #fde047;
    min-height: 64px;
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
</style>
