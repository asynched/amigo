<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { playSfx, triggerHaptic } from '../../audio/sfx';
  import type { PixelIconId } from '../../pixel/icons';
  import { game } from '../../state/game.svelte';
  import PetSprite from '../PetSprite.svelte';
  import PixelIcon from '../PixelIcon.svelte';

  interface Props {
    onExit: () => void;
  }

  let { onExit }: Props = $props();

  interface FallingItem {
    id: number;
    lane: number; // 0..4
    y: number;    // 0..100
    kind: 'good' | 'bad';
    icon: PixelIconId;
    points: number;
  }

  const GOOD_ICONS: { icon: PixelIconId; points: number }[] = [
    { icon: 'apple', points: 2 },
    { icon: 'cake', points: 3 },
    { icon: 'star', points: 4 }
  ];

  let playerLane = $state(2);
  let lives = $state(3);
  let score = $state(0);
  let timeLeft = $state(25);
  let finished = $state(false);
  let items = $state<FallingItem[]>([]);
  let nextItemId = 1;
  let rewardClaimed = false;

  let loopTimer: ReturnType<typeof setInterval> | null = null;
  let clockTimer: ReturnType<typeof setInterval> | null = null;
  let spawnCounter = 0;

  function moveLeft() {
    if (finished) return;
    playerLane = Math.max(0, playerLane - 1);
    playSfx('click', game.settings.soundEnabled);
  }

  function moveRight() {
    if (finished) return;
    playerLane = Math.min(4, playerLane + 1);
    playSfx('click', game.settings.soundEnabled);
  }

  function endGame() {
    if (finished) return;
    finished = true;
    if (loopTimer) clearInterval(loopTimer);
    if (clockTimer) clearInterval(clockTimer);
    if (!rewardClaimed) {
      rewardClaimed = true;
      const coins = Math.max(4, Math.min(35, Math.round(score * 1.1)));
      const xp = Math.max(8, Math.min(32, 6 + Math.round(score * 0.9)));
      game.applyMinigameReward({ coins, xp, happiness: 14, energyCost: 12 });
    }
  }

  onMount(() => {
    clockTimer = setInterval(() => {
      if (finished) return;
      timeLeft -= 1;
      if (timeLeft <= 0) {
        timeLeft = 0;
        endGame();
      }
    }, 1000);

    loopTimer = setInterval(() => {
      if (finished) return;

      spawnCounter += 1;
      if (spawnCounter % 7 === 0) {
        const isBad = Math.random() < 0.25;
        const pick = GOOD_ICONS[Math.floor(Math.random() * GOOD_ICONS.length)];
        items = [
          ...items,
          {
            id: nextItemId++,
            lane: Math.floor(Math.random() * 5),
            y: 0,
            kind: isBad ? 'bad' : 'good',
            icon: isBad ? 'boot' : pick.icon,
            points: isBad ? 0 : pick.points
          }
        ];
      }

      const nextList: FallingItem[] = [];
      for (const item of items) {
        const nextY = item.y + 5.2;
        if (nextY >= 78 && nextY <= 92 && item.lane === playerLane) {
          if (item.kind === 'good') {
            score += item.points;
            playSfx('coin', game.settings.soundEnabled);
            triggerHaptic(12, game.settings.hapticsEnabled);
          } else {
            lives -= 1;
            playSfx('lose', game.settings.soundEnabled);
            triggerHaptic([30, 20], game.settings.hapticsEnabled);
            if (lives <= 0) {
              endGame();
            }
          }
          continue;
        }
        if (nextY < 100) {
          nextList.push({ ...item, y: nextY });
        }
      }
      items = nextList;
    }, 90);
  });

  onDestroy(() => {
    if (loopTimer) clearInterval(loopTimer);
    if (clockTimer) clearInterval(clockTimer);
  });

  let earnedCoins = $derived(Math.max(4, Math.min(35, Math.round(score * 1.1))));
</script>

{#if game.pet}
  <div class="catch-game">
    <div class="game-top pixel-box">
      <div class="lives">
        {#each Array(3) as _, i}
          <span class={i < lives ? 'life-on' : 'life-off'}>
            <PixelIcon name="heart" size={16} />
          </span>
        {/each}
      </div>
      <div class="num-font">PTS {score}</div>
      <div class="num-font">{timeLeft}s</div>
    </div>

    <div class="arena pixel-box">
      {#each [0, 1, 2, 3, 4] as lane}
        <button
          type="button"
          class="lane-tap"
          style={`left: ${lane * 20}%`}
          onclick={() => {
            if (!finished) playerLane = lane;
          }}
          aria-label={`Mover para faixa ${lane + 1}`}
        ></button>
      {/each}

      {#each items as item (item.id)}
        <div
          class="falling-item"
          style={`left: ${item.lane * 20 + 10}%; top: ${item.y}%;`}
        >
          <PixelIcon name={item.icon} size={24} />
        </div>
      {/each}

      <div class="player-pet" style={`left: ${playerLane * 20 + 10}%;`}>
        <PetSprite
          species={game.pet.species}
          paletteId={game.pet.paletteId}
          equipped={game.pet.equipped}
          expression={finished ? 'happy' : 'idle1'}
          animateIdle={false}
          size={48}
        />
      </div>

      {#if finished}
        <div class="result-overlay">
          <div class="result-card pixel-box">
            <h3>Fim de Jogo!</h3>
            <p>Pontuação: <strong class="num-font">{score}</strong></p>
            <p class="reward-line">
              <PixelIcon name="coin" size={16} />
              <span>+{earnedCoins} moedas e +14 alegria!</span>
            </p>
            <button type="button" class="pixel-btn pixel-btn-primary" onclick={onExit}>
              Voltar aos jogos
            </button>
          </div>
        </div>
      {/if}
    </div>

    <div class="controls-row">
      <button type="button" class="pixel-btn ctrl-btn" onclick={moveLeft} disabled={finished}>
        ◀ Esquerda
      </button>
      <button type="button" class="pixel-btn ctrl-btn" onclick={moveRight} disabled={finished}>
        Direita ▶
      </button>
    </div>
  </div>
{/if}

<style>
  .catch-game {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .game-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 12px;
    font-size: 0.86rem;
  }

  .lives {
    display: flex;
    gap: 4px;
  }

  .life-off {
    opacity: 0.25;
  }

  .arena {
    position: relative;
    flex: 1;
    min-height: 240px;
    background: linear-gradient(180deg, #bae6fd 0%, #e0f2fe 78%, #86efac 78%, #4ade80 100%);
    overflow: hidden;
  }

  .lane-tap {
    position: absolute;
    top: 0;
    bottom: 0;
    width: 20%;
    background: transparent;
    border: none;
    border-right: 1px dashed rgba(35, 25, 52, 0.08);
    cursor: pointer;
    z-index: 2;
  }

  .falling-item {
    position: absolute;
    transform: translate(-50%, -50%);
    z-index: 3;
    pointer-events: none;
  }

  .player-pet {
    position: absolute;
    bottom: 6px;
    transform: translateX(-50%);
    z-index: 4;
    pointer-events: none;
    transition: left 80ms steps(3);
  }

  .controls-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
  }

  .ctrl-btn {
    padding: 12px;
    font-size: 1rem;
  }

  .result-overlay {
    position: absolute;
    inset: 0;
    z-index: 10;
    background: rgba(18, 14, 28, 0.55);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
  }

  .result-card {
    width: 100%;
    max-width: 280px;
    padding: 14px;
    text-align: center;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .result-card h3,
  .result-card p {
    margin: 0;
  }

  .reward-line {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    font-weight: 700;
    color: #15803d;
  }
</style>
