<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { playPetVoice, playSfx, triggerHaptic } from '../../audio/sfx';
  import { game } from '../../state/game.svelte';
  import PixelIcon from '../PixelIcon.svelte';

  interface Props {
    onExit: () => void;
    onReplay: () => void;
  }

  let { onExit, onReplay }: Props = $props();

  const GRID_SIZE = 12;
  const ENERGY_COST = 12;
  const BONUS_MAX_STEPS = 24;

  interface Point {
    x: number;
    y: number;
  }

  type Dir = 'up' | 'down' | 'left' | 'right';

  const CELLS: { x: number; y: number; light: boolean }[] = Array.from(
    { length: GRID_SIZE * GRID_SIZE },
    (_, idx) => {
      const x = idx % GRID_SIZE;
      const y = Math.floor(idx / GRID_SIZE);
      return { x, y, light: (x + y) % 2 === 0 };
    }
  );

  let snake = $state<Point[]>([
    { x: 5, y: 6 },
    { x: 4, y: 6 },
    { x: 3, y: 6 }
  ]);
  let dir = $state<Dir>('right');
  let dirQueue: Dir[] = [];
  let food = $state<Point>({ x: 9, y: 6 });
  let bonusStar = $state<Point | null>(null);
  let bonusStepsLeft = $state(0);
  let applesEaten = $state(0);
  let score = $state(0);
  let started = $state(false);
  let finished = $state(false);
  let wonBoard = $state(false);
  let isNewRecord = $state(false);

  let boardEl = $state<HTMLDivElement | null>(null);
  let loopTimer: ReturnType<typeof setTimeout> | null = null;
  let rewardClaimed = false;
  let unmounted = false;
  let touchStartX = 0;
  let touchStartY = 0;

  function isOpposite(a: Dir, b: Dir): boolean {
    return (
      (a === 'up' && b === 'down') ||
      (a === 'down' && b === 'up') ||
      (a === 'left' && b === 'right') ||
      (a === 'right' && b === 'left')
    );
  }

  function findFreeCell(body: Point[], exclude?: Point | null): Point | null {
    const occupied = new Set(body.map((p) => `${p.x},${p.y}`));
    if (exclude) occupied.add(`${exclude.x},${exclude.y}`);

    const free: Point[] = [];
    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        if (!occupied.has(`${x},${y}`)) {
          free.push({ x, y });
        }
      }
    }
    if (free.length === 0) return null;
    return free[Math.floor(Math.random() * free.length)];
  }

  function startMoving() {
    if (started || finished || unmounted) return;
    started = true;
    playSfx('click', game.settings.soundEnabled);
    step();
  }

  function setDirection(next: Dir) {
    if (finished || unmounted) return;

    if (!started) {
      if (isOpposite('right', next)) return;
      if (next !== 'right') {
        dirQueue = [next];
      }
      startMoving();
      return;
    }

    const lastScheduled = dirQueue.length > 0 ? dirQueue[dirQueue.length - 1] : dir;
    if (next === lastScheduled || isOpposite(lastScheduled, next)) {
      return;
    }
    if (dirQueue.length < 2) {
      dirQueue = [...dirQueue, next];
    }
  }

  function handleKey(e: KeyboardEvent) {
    if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
      e.preventDefault();
      setDirection('up');
    } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
      e.preventDefault();
      setDirection('down');
    } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      e.preventDefault();
      setDirection('left');
    } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      e.preventDefault();
      setDirection('right');
    } else if ((e.code === 'Space' || e.key === 'Enter') && !started && !finished) {
      e.preventDefault();
      startMoving();
    }
  }

  function handleTouchStart(e: TouchEvent) {
    const t = e.touches[0];
    if (!t) return;
    touchStartX = t.clientX;
    touchStartY = t.clientY;
  }

  function handleTouchMove(e: TouchEvent) {
    // Prevent mobile pull-to-refresh or page scrolling during swipes
    e.preventDefault();
  }

  function handleTouchEnd(e: TouchEvent) {
    const t = e.changedTouches[0];
    if (!t) return;
    const dx = t.clientX - touchStartX;
    const dy = t.clientY - touchStartY;
    if (Math.abs(dx) < 18 && Math.abs(dy) < 18) {
      if (!started && !finished) {
        startMoving();
      }
      return;
    }
    if (Math.abs(dx) > Math.abs(dy)) {
      setDirection(dx > 0 ? 'right' : 'left');
    } else {
      setDirection(dy > 0 ? 'down' : 'up');
    }
  }

  function finishGame(won: boolean) {
    if (finished || unmounted) return;
    finished = true;
    wonBoard = won;
    if (loopTimer) {
      clearTimeout(loopTimer);
      loopTimer = null;
    }
    if (!rewardClaimed) {
      rewardClaimed = true;
      const prevBest = game.save.highScores.snake ?? 0;
      isNewRecord = score > prevBest;

      const coins = Math.max(5, Math.min(44, Math.round(score * 0.6)));
      const xp = Math.max(8, Math.min(38, 8 + Math.round(score * 0.5)));
      game.applyMinigameReward({
        coins,
        xp,
        happiness: 15,
        energyCost: ENERGY_COST,
        gameId: 'snake',
        score
      });

      if (game.pet && won) {
        playPetVoice(game.pet.species, 'happy', game.settings.soundEnabled);
      }
    }
  }

  function scheduleNextStep() {
    if (finished || unmounted) return;
    const delay = Math.max(122, 222 - Math.floor(score / 10) * 7);
    loopTimer = setTimeout(step, delay);
  }

  function step() {
    if (finished || unmounted) return;
    if (dirQueue.length > 0) {
      dir = dirQueue.shift()!;
    }

    const head = snake[0];
    const nextHead: Point = {
      x: head.x + (dir === 'right' ? 1 : dir === 'left' ? -1 : 0),
      y: head.y + (dir === 'down' ? 1 : dir === 'up' ? -1 : 0)
    };

    // Wall collision
    if (
      nextHead.x < 0 ||
      nextHead.x >= GRID_SIZE ||
      nextHead.y < 0 ||
      nextHead.y >= GRID_SIZE
    ) {
      playSfx('hurt', game.settings.soundEnabled);
      triggerHaptic([30, 20], game.settings.hapticsEnabled);
      finishGame(false);
      return;
    }

    const eatingApple = nextHead.x === food.x && nextHead.y === food.y;
    const eatingBonus =
      bonusStar !== null && nextHead.x === bonusStar.x && nextHead.y === bonusStar.y;
    const growing = eatingApple || eatingBonus;

    const bodyToCheck = growing ? snake : snake.slice(0, -1);
    if (bodyToCheck.some((p) => p.x === nextHead.x && p.y === nextHead.y)) {
      playSfx('hurt', game.settings.soundEnabled);
      triggerHaptic([30, 20], game.settings.hapticsEnabled);
      finishGame(false);
      return;
    }

    const nextSnake = growing ? [nextHead, ...snake] : [nextHead, ...snake.slice(0, -1)];
    snake = nextSnake;

    if (eatingBonus) {
      score += 15;
      bonusStar = null;
      bonusStepsLeft = 0;
      playSfx('favorite', game.settings.soundEnabled);
      triggerHaptic([16, 20], game.settings.hapticsEnabled);
    } else if (bonusStar !== null) {
      if (bonusStepsLeft <= 1) {
        bonusStar = null;
        bonusStepsLeft = 0;
      } else {
        bonusStepsLeft -= 1;
      }
    }

    if (eatingApple) {
      score += 5;
      applesEaten += 1;
      playSfx('coin', game.settings.soundEnabled);
      triggerHaptic(12, game.settings.hapticsEnabled);

      if (nextSnake.length >= GRID_SIZE * GRID_SIZE) {
        playSfx('win', game.settings.soundEnabled);
        finishGame(true);
        return;
      }

      const nextFoodPos = findFreeCell(nextSnake, bonusStar);
      if (nextFoodPos) {
        food = nextFoodPos;
      }

      if (applesEaten % 5 === 0 && bonusStar === null) {
        const starPos = findFreeCell(nextSnake, food);
        if (starPos) {
          bonusStar = starPos;
          bonusStepsLeft = BONUS_MAX_STEPS;
        }
      }
    } else if (eatingBonus && nextSnake.length >= GRID_SIZE * GRID_SIZE) {
      playSfx('win', game.settings.soundEnabled);
      finishGame(true);
      return;
    }

    scheduleNextStep();
  }

  function headEyes(head: Point, d: Dir): [Point, Point] {
    if (d === 'right') {
      return [
        { x: head.x + 0.68, y: head.y + 0.2 },
        { x: head.x + 0.68, y: head.y + 0.64 }
      ];
    }
    if (d === 'left') {
      return [
        { x: head.x + 0.16, y: head.y + 0.2 },
        { x: head.x + 0.16, y: head.y + 0.64 }
      ];
    }
    if (d === 'up') {
      return [
        { x: head.x + 0.2, y: head.y + 0.16 },
        { x: head.x + 0.64, y: head.y + 0.16 }
      ];
    }
    return [
      { x: head.x + 0.2, y: head.y + 0.68 },
      { x: head.x + 0.64, y: head.y + 0.68 }
    ];
  }

  onMount(() => {
    if (typeof window === 'undefined') return;
    window.addEventListener('keydown', handleKey);
    const el = boardEl;
    if (el) {
      el.addEventListener('touchmove', handleTouchMove, { passive: false });
    }

    return () => {
      window.removeEventListener('keydown', handleKey);
      if (el) {
        el.removeEventListener('touchmove', handleTouchMove);
      }
    };
  });

  onDestroy(() => {
    unmounted = true;
    if (loopTimer) {
      clearTimeout(loopTimer);
      loopTimer = null;
    }
  });

  let earnedCoins = $derived(Math.max(5, Math.min(44, Math.round(score * 0.6))));
  let canReplay = $derived((game.pet?.stats.energy ?? 0) >= ENERGY_COST);
  let bonusPct = $derived(Math.round((bonusStepsLeft / BONUS_MAX_STEPS) * 100));
</script>

<div class="snake-game">
  <div class="snake-top pixel-box">
    <button
      type="button"
      class="pixel-btn mini-back-btn"
      onclick={onExit}
      aria-label="Sair do jogo"
    >
      <PixelIcon name="back" size={14} />
    </button>
    <span class="snake-title">Cobrinha Retrô</span>
    <span class="num-font">PTS {score}</span>
  </div>

  <div class="bonus-bar-slot">
    {#if bonusStar !== null}
      <div class="bonus-hud pixel-box-soft">
        <span class="bonus-label num-font">★ BÔNUS +15</span>
        <div class="bonus-track">
          <div class="bonus-fill" style={`width: ${bonusPct}%;`}></div>
        </div>
      </div>
    {:else}
      <div class="apples-hint num-font">
        Maçãs: {applesEaten} (★ a cada 5)
      </div>
    {/if}
  </div>

  <div
    bind:this={boardEl}
    class="board-wrap pixel-box"
    role="application"
    aria-label="Tabuleiro Cobrinha Retrô"
    ontouchstart={handleTouchStart}
    ontouchend={handleTouchEnd}
  >
    <svg
      viewBox="0 0 12 12"
      shape-rendering="crispEdges"
      class="snake-svg"
      role="img"
      aria-label="Tabuleiro Cobrinha"
    >
      <!-- GBC LCD checkerboard -->
      {#each CELLS as cell}
        <rect
          x={cell.x}
          y={cell.y}
          width="1"
          height="1"
          fill={cell.light ? '#9bbc0f' : '#93b40e'}
        />
      {/each}

      <!-- Pulsing Apple Food -->
      <g class="food-pulse">
        <rect x={food.x + 0.14} y={food.y + 0.14} width="0.72" height="0.72" fill="#dc2626" />
        <rect x={food.x + 0.28} y={food.y + 0.24} width="0.2" height="0.2" fill="#fca5a5" />
      </g>

      <!-- Timed Golden Bonus Star -->
      {#if bonusStar !== null}
        <g class="bonus-pulse">
          <rect
            x={bonusStar.x + 0.1}
            y={bonusStar.y + 0.1}
            width="0.8"
            height="0.8"
            fill="#eab308"
          />
          <rect
            x={bonusStar.x + 0.24}
            y={bonusStar.y + 0.24}
            width="0.52"
            height="0.52"
            fill="#fef08a"
          />
        </g>
      {/if}

      <!-- Snake Segments (inset 0.82 so coils separate clearly) -->
      {#each snake as seg, i}
        <rect
          x={seg.x + 0.09}
          y={seg.y + 0.09}
          width="0.82"
          height="0.82"
          fill={i === 0 ? '#0f380f' : i % 2 === 1 ? '#306230' : '#244d24'}
        />
      {/each}

      <!-- Directional eyes on head -->
      {#if snake.length > 0}
        {@const eyes = headEyes(snake[0], dir)}
        <rect x={eyes[0].x} y={eyes[0].y} width="0.16" height="0.16" fill="#c4d85b" />
        <rect x={eyes[1].x} y={eyes[1].y} width="0.16" height="0.16" fill="#c4d85b" />
      {/if}
    </svg>

    {#if !started && !finished}
      <button
        type="button"
        class="ready-overlay"
        onclick={startMoving}
        aria-label="Toque ou deslize para começar"
      >
        <span class="ready-chip pixel-box">
          Toque ou deslize para começar!
        </span>
      </button>
    {/if}

    {#if finished}
      <div class="result-overlay">
        <div class="result-card pixel-box">
          {#if isNewRecord && score > 0}
            <div class="record-badge num-font">★ NOVO RECORDE!</div>
          {/if}
          <h3>{wonBoard ? 'Tabuleiro Completo!' : 'Fim de Jogo!'}</h3>
          <p>Pontuação: <strong class="num-font">{score}</strong></p>
          <p class="reward-line">
            <PixelIcon name="coin" size={16} />
            <span>+{earnedCoins} moedas e +15 alegria!</span>
          </p>
          <div class="result-actions">
            <button
              type="button"
              class="pixel-btn pixel-btn-primary"
              onclick={onReplay}
              disabled={!canReplay}
            >
              Jogar de novo
            </button>
            <button type="button" class="pixel-btn" onclick={onExit}>
              Voltar
            </button>
          </div>
        </div>
      </div>
    {/if}
  </div>

  <!-- Ergonomic 3x3 Cross D-Pad -->
  <div class="dpad" aria-label="Controles direcionais">
    <div></div>
    <button
      type="button"
      class="pixel-btn dpad-btn"
      onclick={() => setDirection('up')}
      disabled={finished}
      aria-label="Cima"
    >
      ▲
    </button>
    <div></div>
    <button
      type="button"
      class="pixel-btn dpad-btn"
      onclick={() => setDirection('left')}
      disabled={finished}
      aria-label="Esquerda"
    >
      ◀
    </button>
    <div class="dpad-center"></div>
    <button
      type="button"
      class="pixel-btn dpad-btn"
      onclick={() => setDirection('right')}
      disabled={finished}
      aria-label="Direita"
    >
      ▶
    </button>
    <div></div>
    <button
      type="button"
      class="pixel-btn dpad-btn"
      onclick={() => setDirection('down')}
      disabled={finished}
      aria-label="Baixo"
    >
      ▼
    </button>
    <div></div>
  </div>
</div>

<style>
  .snake-game {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
  }

  .snake-top {
    width: 100%;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 6px;
    padding: 6px 10px;
    font-weight: 700;
    font-size: 0.84rem;
  }

  .mini-back-btn {
    padding: 4px 6px;
    min-width: 28px;
    min-height: 28px;
    box-shadow: 0 2px 0 var(--border);
  }

  .snake-title {
    flex: 1;
    text-align: center;
  }

  .bonus-bar-slot {
    width: min(100%, 232px);
    height: 22px;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .bonus-hud {
    width: 100%;
    padding: 2px 6px;
    display: flex;
    align-items: center;
    gap: 6px;
    background: #fef9c3;
  }

  .bonus-label {
    font-size: 0.64rem;
    font-weight: 700;
    color: #a16207;
    white-space: nowrap;
  }

  .bonus-track {
    flex: 1;
    height: 8px;
    background: #e5e7eb;
    border: 2px solid var(--border);
  }

  .bonus-fill {
    height: 100%;
    background: #eab308;
    transition: width 80ms linear;
  }

  .apples-hint {
    font-size: 0.68rem;
    color: var(--ink-muted);
  }

  .board-wrap {
    position: relative;
    width: min(100%, 228px);
    aspect-ratio: 1 / 1;
    padding: 4px;
    background: #0f380f;
    touch-action: none;
  }

  .snake-svg {
    width: 100%;
    height: 100%;
    display: block;
    touch-action: none;
  }

  .food-pulse,
  .bonus-pulse {
    transform-box: fill-box;
    transform-origin: center;
    animation: lcd-pulse 420ms steps(2) infinite;
  }

  @keyframes lcd-pulse {
    0%,
    100% {
      transform: scale(1);
    }
    50% {
      transform: scale(0.84);
    }
  }

  .ready-overlay {
    position: absolute;
    inset: 0;
    z-index: 6;
    width: 100%;
    height: 100%;
    border: none;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 12px;
    background: rgba(15, 56, 15, 0.22);
    cursor: pointer;
  }

  .ready-chip {
    padding: 8px 10px;
    text-align: center;
    font-size: 0.8rem;
    font-weight: 700;
    background: #fef9c3;
  }

  .dpad {
    display: grid;
    grid-template-columns: repeat(3, 52px);
    grid-template-rows: repeat(3, 44px);
    gap: 4px;
  }

  .dpad-btn {
    width: 52px;
    height: 44px;
    padding: 0;
    font-size: 1rem;
  }

  .dpad-center {
    width: 52px;
    height: 44px;
  }

  .result-overlay {
    position: absolute;
    inset: 0;
    z-index: 10;
    background: rgba(18, 14, 28, 0.65);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 10px;
  }

  .result-card {
    width: 100%;
    padding: 10px;
    text-align: center;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .result-card h3,
  .result-card p {
    margin: 0;
  }

  .record-badge {
    align-self: center;
    padding: 2px 7px;
    background: #fde047;
    color: #231934;
    border: 2px solid var(--border);
    font-size: 0.68rem;
    font-weight: 700;
  }

  .reward-line {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    font-size: 0.84rem;
    font-weight: 700;
    color: #15803d;
  }

  .result-actions {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 6px;
    margin-top: 2px;
  }

  .result-actions .pixel-btn {
    padding: 7px 6px;
    font-size: 0.8rem;
  }
</style>
