<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { playComboSfx, playPetVoice, playSfx, triggerHaptic } from '../../audio/sfx';
  import { getFoodById } from '../../data/catalog';
  import { SPECIES_PERSONALITY } from '../../data/personalities';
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

  const ENERGY_COST = 12;

  interface FallingItem {
    id: number;
    lane: number; // 0..4
    y: number; // 0..100
    speed: number; // % per second
    kind: 'good' | 'fav' | 'bad';
    icon: PixelIconId;
    points: number;
    warnTimer: number; // seconds left showing top red '!' before dropping
  }

  interface CatchPop {
    id: number;
    lane: number;
    text: string;
    tone: 'good' | 'fav' | 'bad';
  }

  let playerLane = $state(2);
  let facingLeft = $state(false);
  let lives = $state(3);
  let score = $state(0);
  let streak = $state(0);
  let timeLeft = $state(25);
  let finished = $state(false);
  let isNewRecord = $state(false);
  let items = $state<FallingItem[]>([]);
  let pops = $state<CatchPop[]>([]);
  let readyBanner = $state(true);
  let waveBanner = $state<string | null>(null);
  let hurtFlash = $state(false);
  let petState = $state<'idle' | 'walk' | 'eat' | 'excited' | 'sad'>('idle');

  let nextItemId = 1;
  let nextPopId = 1;
  let readyTimer = 0.7;
  let secondAcc = 0;
  let spawnTimer = 0.2;
  let waveBannerTimer = 0;
  let wave3Announced = false;
  let petStateTimer = 0;
  let hurtTimer = 0;
  let trailQueue: number[] = [];
  let pointerSteerActive = false;
  let rewardClaimed = false;
  let unmounted = false;
  let rafId: number | null = null;
  let lastFrameMs = 0;
  const popTimers = new Set<ReturnType<typeof setTimeout>>();

  let favFoodIcon = $derived<PixelIconId>(
    game.pet
      ? getFoodById(SPECIES_PERSONALITY[game.pet.species].favoriteFoodId).icon
      : 'pizza'
  );

  let multiplier = $derived(streak >= 10 ? 3 : streak >= 5 ? 2 : 1);

  function addPop(lane: number, text: string, tone: CatchPop['tone']) {
    const id = nextPopId++;
    pops = [...pops, { id, lane, text, tone }];
    const timer = setTimeout(() => {
      popTimers.delete(timer);
      if (!unmounted) {
        pops = pops.filter((p) => p.id !== id);
      }
    }, 620);
    popTimers.add(timer);
  }

  function setPetMotion(state: typeof petState, durationSec: number) {
    petState = state;
    petStateTimer = durationSec;
  }

  function moveToLane(nextLane: number, playClick = false) {
    if (finished || unmounted) return;
    const clamped = Math.max(0, Math.min(4, nextLane));
    if (clamped === playerLane) return;
    facingLeft = clamped < playerLane;
    playerLane = clamped;
    if (petState === 'idle' || petState === 'walk') {
      setPetMotion('walk', 0.22);
    }
    if (playClick) {
      playSfx('click', game.settings.soundEnabled);
    }
  }

  function moveLeft() {
    moveToLane(playerLane - 1, true);
  }

  function moveRight() {
    moveToLane(playerLane + 1, true);
  }

  function steerFromClientX(clientX: number, el: HTMLElement) {
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const rel = Math.max(0, Math.min(0.999, (clientX - rect.left) / rect.width));
    moveToLane(Math.floor(rel * 5), false);
  }

  function handleArenaPointerDown(e: PointerEvent) {
    if (finished) return;
    pointerSteerActive = true;
    const el = e.currentTarget as HTMLElement;
    el.setPointerCapture?.(e.pointerId);
    steerFromClientX(e.clientX, el);
  }

  function handleArenaPointerMove(e: PointerEvent) {
    if (!pointerSteerActive || finished) return;
    steerFromClientX(e.clientX, e.currentTarget as HTMLElement);
  }

  function handleArenaPointerEnd() {
    pointerSteerActive = false;
  }

  function handleKey(e: KeyboardEvent) {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      e.preventDefault();
      moveLeft();
    } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      e.preventDefault();
      moveRight();
    }
  }

  function pickSafeLane(forBad: boolean): number | null {
    const candidates = [0, 1, 2, 3, 4].filter((lane) => {
      if (forBad) {
        // Never spawn a boot overlapping a good/fav/bad item near top
        return !items.some((it) => it.lane === lane && it.y < 30);
      }
      // Avoid spawning a good item directly on top of a warning/fresh boot
      return !items.some((it) => it.lane === lane && it.kind === 'bad' && it.y < 24);
    });
    if (candidates.length === 0) return null;
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  function spawnWaveItem() {
    const wave = timeLeft > 17 ? 1 : timeLeft > 8 ? 2 : 3;

    // Wave 3 diagonal snack trails
    if (wave === 3 && trailQueue.length === 0 && Math.random() < 0.42) {
      const startLeft = Math.random() < 0.5;
      trailQueue = startLeft ? [0, 1, 2, 3, 4] : [4, 3, 2, 1, 0];
    }

    if (trailQueue.length > 0) {
      const trailLane = trailQueue.shift()!;
      const blockedByBoot = items.some(
        (it) => it.lane === trailLane && it.kind === 'bad' && it.y < 26
      );
      if (!blockedByBoot) {
        const isFav = Math.random() < 0.22;
        const icon: PixelIconId = isFav
          ? favFoodIcon
          : Math.random() < 0.45
            ? 'star'
            : Math.random() < 0.5
              ? 'cake'
              : 'apple';
        const points = isFav ? 6 : icon === 'star' ? 4 : icon === 'cake' ? 3 : 2;
        items = [
          ...items,
          {
            id: nextItemId++,
            lane: trailLane,
            y: 4,
            speed: 52,
            kind: isFav ? 'fav' : 'good',
            icon,
            points,
            warnTimer: 0
          }
        ];
        return;
      }
    }

    const badChance = wave === 1 ? 0.16 : wave === 2 ? 0.24 : 0.28;
    const isBad = Math.random() < badChance;
    const lane = pickSafeLane(isBad);
    if (lane === null) return;

    if (isBad) {
      const isWave3Boot = wave === 3;
      items = [
        ...items,
        {
          id: nextItemId++,
          lane,
          y: isWave3Boot ? 6 : 2,
          speed: wave === 1 ? 38 : wave === 2 ? 48 : 66,
          kind: 'bad',
          icon: 'boot',
          points: 0,
          warnTimer: isWave3Boot ? 0.48 : 0
        }
      ];
      return;
    }

    // Good or Species Favorite Food (Wave 2+)
    const favChance = wave === 1 ? 0 : wave === 2 ? 0.22 : 0.25;
    if (Math.random() < favChance) {
      items = [
        ...items,
        {
          id: nextItemId++,
          lane,
          y: 2,
          speed: wave === 2 ? 46 : 54,
          kind: 'fav',
          icon: favFoodIcon,
          points: 6,
          warnTimer: 0
        }
      ];
      return;
    }

    const roll = Math.random();
    const pick: { icon: PixelIconId; points: number } =
      wave === 1
        ? roll < 0.6
          ? { icon: 'apple', points: 2 }
          : { icon: 'cake', points: 3 }
        : roll < 0.42
          ? { icon: 'apple', points: 2 }
          : roll < 0.78
            ? { icon: 'cake', points: 3 }
            : { icon: 'star', points: 4 };

    items = [
      ...items,
      {
        id: nextItemId++,
        lane,
        y: 2,
        speed: wave === 1 ? 36 : wave === 2 ? 45 : 53,
        kind: 'good',
        icon: pick.icon,
        points: pick.points,
        warnTimer: 0
      }
    ];
  }

  function endGame() {
    if (finished || unmounted) return;
    finished = true;
    pointerSteerActive = false;
    if (rafId !== null && typeof window !== 'undefined') {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (!rewardClaimed) {
      rewardClaimed = true;
      const prevBest = game.save.highScores.catch ?? 0;
      isNewRecord = score > prevBest;

      const coins = Math.max(4, Math.min(38, Math.round(score * 0.8)));
      const xp = Math.max(8, Math.min(34, 6 + Math.round(score * 0.65)));
      game.applyMinigameReward({
        coins,
        xp,
        happiness: 14,
        energyCost: ENERGY_COST,
        gameId: 'catch',
        score
      });

      if (game.pet && lives > 0) {
        playPetVoice(game.pet.species, 'happy', game.settings.soundEnabled);
      }
    }
  }

  function tick(now: number) {
    if (unmounted || finished) return;
    const dt = lastFrameMs === 0 ? 0.016 : Math.min(0.05, Math.max(0.001, (now - lastFrameMs) / 1000));
    lastFrameMs = now;

    if (readyTimer > 0) {
      readyTimer = Math.max(0, readyTimer - dt);
      if (readyTimer === 0) {
        readyBanner = false;
      }
    } else {
      secondAcc += dt;
      if (secondAcc >= 1) {
        secondAcc -= 1;
        timeLeft = Math.max(0, timeLeft - 1);
        if (timeLeft === 8 && !wave3Announced) {
          wave3Announced = true;
          waveBanner = 'CHUVA DE PETISCOS!';
          waveBannerTimer = 1.6;
          playSfx('play', game.settings.soundEnabled);
        }
        if (timeLeft <= 0) {
          endGame();
          return;
        }
      }

      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        spawnWaveItem();
        if (trailQueue.length > 0) {
          spawnTimer = 0.24;
        } else {
          spawnTimer = timeLeft > 17 ? 0.68 : timeLeft > 8 ? 0.52 : 0.38;
        }
      }
    }

    if (waveBannerTimer > 0) {
      waveBannerTimer = Math.max(0, waveBannerTimer - dt);
      if (waveBannerTimer === 0) waveBanner = null;
    }

    if (petStateTimer > 0) {
      petStateTimer = Math.max(0, petStateTimer - dt);
      if (petStateTimer === 0) petState = 'idle';
    }

    if (hurtTimer > 0) {
      hurtTimer = Math.max(0, hurtTimer - dt);
      hurtFlash = hurtTimer > 0;
    }

    const nextList: FallingItem[] = [];
    for (const item of items) {
      if (item.warnTimer > 0) {
        nextList.push({ ...item, warnTimer: Math.max(0, item.warnTimer - dt) });
        continue;
      }

      const nextY = item.y + item.speed * dt;
      if (nextY >= 78 && nextY <= 92 && item.lane === playerLane) {
        if (item.kind === 'bad') {
          lives -= 1;
          streak = 0;
          hurtTimer = 0.35;
          hurtFlash = true;
          setPetMotion('sad', 0.5);
          addPop(item.lane, '-1 ❤', 'bad');
          playSfx('hurt', game.settings.soundEnabled);
          triggerHaptic([30, 20], game.settings.hapticsEnabled);
          if (lives <= 0) {
            endGame();
            return;
          }
        } else {
          streak += 1;
          const mult = streak >= 10 ? 3 : streak >= 5 ? 2 : 1;
          const gained = item.points * mult;
          score += gained;
          const isSpecial = item.kind === 'fav' || mult > 1;
          setPetMotion(item.kind === 'fav' || streak >= 5 ? 'excited' : 'eat', 0.38);
          addPop(
            item.lane,
            mult > 1 ? `+${gained} x${mult}` : `+${gained}`,
            item.kind === 'fav' ? 'fav' : 'good'
          );
          playComboSfx(streak, game.settings.soundEnabled);
          triggerHaptic(isSpecial ? 18 : 12, game.settings.hapticsEnabled);
        }
        continue;
      }

      if (nextY < 100) {
        nextList.push({ ...item, y: nextY });
      } else if (item.kind !== 'bad') {
        // Missed food breaks streak gently? Wait: keep streak fair if missed?
        // Actually breaking streak on missed food or only on boot? Let's keep streak on catches and reset on boot hit so kids/mobile players aren't punished harshly during trails!
      }
    }
    items = nextList;

    rafId = requestAnimationFrame(tick);
  }

  onMount(() => {
    if (typeof window === 'undefined') return;
    window.addEventListener('keydown', handleKey);
    lastFrameMs = performance.now();
    rafId = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('keydown', handleKey);
    };
  });

  onDestroy(() => {
    unmounted = true;
    if (rafId !== null && typeof window !== 'undefined') {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    for (const timer of popTimers) clearTimeout(timer);
    popTimers.clear();
  });

  let petAnim = $derived<AnimationState>(finished ? 'happy' : petState);
  let earnedCoins = $derived(Math.max(4, Math.min(38, Math.round(score * 0.8))));
  let canReplay = $derived((game.pet?.stats.energy ?? 0) >= ENERGY_COST);
</script>

{#if game.pet}
  <div class="catch-game">
    <div class="game-top pixel-box">
      <button
        type="button"
        class="pixel-btn mini-back-btn"
        onclick={onExit}
        aria-label="Sair do jogo"
      >
        <PixelIcon name="back" size={14} />
      </button>
      <div class="lives">
        {#each Array(3) as _, i}
          <span class={i < lives ? 'life-on' : 'life-off'}>
            <PixelIcon name="heart" size={15} />
          </span>
        {/each}
      </div>
      <div class="score-wrap">
        <span class="num-font">PTS {score}</span>
        {#if multiplier > 1}
          <span class="combo-chip num-font">x{multiplier}</span>
        {/if}
      </div>
      <div class={`num-font ${timeLeft <= 8 ? 'time-rush' : ''}`}>{timeLeft}s</div>
    </div>

    <div
      class={`arena pixel-box ${hurtFlash ? 'is-hurt' : ''}`}
      role="application"
      aria-label="Arena Pega-Petisco: toque ou deslize entre as 5 faixas"
      onpointerdown={handleArenaPointerDown}
      onpointermove={handleArenaPointerMove}
      onpointerup={handleArenaPointerEnd}
      onpointercancel={handleArenaPointerEnd}
    >
      {#each [0, 1, 2, 3, 4] as lane}
        <div
          class={`lane-guide ${lane === playerLane ? 'is-active' : ''}`}
          style={`left: ${lane * 20}%`}
        ></div>
      {/each}

      {#each items as item (item.id)}
        {#if item.warnTimer > 0}
          <div
            class="warn-marker num-font"
            style={`left: ${item.lane * 20 + 10}%;`}
          >
            !
          </div>
        {:else}
          <div
            class={`falling-item ${item.kind === 'fav' ? 'is-fav' : ''}`}
            style={`left: ${item.lane * 20 + 10}%; top: ${item.y}%;`}
          >
            <PixelIcon name={item.icon} size={item.kind === 'fav' ? 28 : 24} />
          </div>
        {/if}
      {/each}

      {#each pops as pop (pop.id)}
        <span
          class={`catch-pop num-font tone-${pop.tone}`}
          style={`left: ${pop.lane * 20 + 10}%;`}
        >
          {pop.text}
        </span>
      {/each}

      <div class="player-pet" style={`left: ${playerLane * 20 + 10}%;`}>
        <PetSprite
          species={game.pet.species}
          paletteId={game.pet.paletteId}
          equipped={game.pet.equipped}
          animation={petAnim}
          flipX={facingLeft}
          size={48}
        />
      </div>

      {#if readyBanner}
        <div class="wave-banner num-font">PRONTO!</div>
      {:else if waveBanner}
        <div class="wave-banner is-rush num-font">{waveBanner}</div>
      {/if}

      {#if finished}
        <div class="result-overlay">
          <div class="result-card pixel-box">
            {#if isNewRecord && score > 0}
              <div class="record-badge num-font">★ NOVO RECORDE!</div>
            {/if}
            <h3>Fim de Jogo!</h3>
            <p>Pontuação: <strong class="num-font">{score}</strong></p>
            <p class="reward-line">
              <PixelIcon name="coin" size={16} />
              <span>+{earnedCoins} moedas e +14 alegria!</span>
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
    gap: 8px;
  }

  .game-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    padding: 6px 10px;
    font-size: 0.84rem;
  }

  .mini-back-btn {
    padding: 4px 6px;
    min-width: 28px;
    min-height: 28px;
    box-shadow: 0 2px 0 var(--border);
  }

  .lives {
    display: flex;
    gap: 3px;
  }

  .life-off {
    opacity: 0.25;
  }

  .score-wrap {
    display: flex;
    align-items: center;
    gap: 4px;
  }

  .combo-chip {
    padding: 1px 5px;
    background: #fde047;
    border: 2px solid var(--border);
    font-size: 0.7rem;
    font-weight: 700;
  }

  .time-rush {
    color: #dc2626;
  }

  .arena {
    position: relative;
    flex: 1;
    min-height: 230px;
    background: linear-gradient(180deg, #bae6fd 0%, #e0f2fe 78%, #86efac 78%, #4ade80 100%);
    overflow: hidden;
    touch-action: none;
    cursor: pointer;
  }

  .arena.is-hurt {
    background: linear-gradient(180deg, #fecaca 0%, #fee2e2 78%, #86efac 78%, #4ade80 100%);
  }

  .lane-guide {
    position: absolute;
    top: 0;
    bottom: 0;
    width: 20%;
    border-right: 1px dashed rgba(35, 25, 52, 0.1);
    pointer-events: none;
    z-index: 1;
  }

  .lane-guide.is-active {
    background: rgba(255, 255, 255, 0.16);
  }

  .warn-marker {
    position: absolute;
    top: 8px;
    transform: translateX(-50%);
    z-index: 4;
    width: 22px;
    height: 22px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: #ef4444;
    color: #ffffff;
    border: 2px solid var(--border);
    font-size: 0.85rem;
    font-weight: 700;
    pointer-events: none;
    animation: warn-pulse 220ms steps(2) infinite;
  }

  @keyframes warn-pulse {
    0%,
    100% {
      transform: translateX(-50%) scale(1);
    }
    50% {
      transform: translateX(-50%) scale(1.16);
    }
  }

  .falling-item {
    position: absolute;
    transform: translate(-50%, -50%);
    z-index: 3;
    pointer-events: none;
  }

  .falling-item.is-fav {
    padding: 3px;
    border-radius: 50%;
    background: rgba(253, 224, 71, 0.45);
    filter: drop-shadow(0 0 5px rgba(250, 204, 21, 0.9));
  }

  .catch-pop {
    position: absolute;
    bottom: 58px;
    transform: translateX(-50%);
    z-index: 6;
    font-size: 0.85rem;
    font-weight: 700;
    text-shadow: 1px 1px 0 #ffffff, -1px -1px 0 #ffffff;
    pointer-events: none;
    animation: pixel-float-up 600ms steps(6) forwards;
  }

  .tone-good {
    color: #15803d;
  }

  .tone-fav {
    color: #b45309;
  }

  .tone-bad {
    color: #dc2626;
  }

  .player-pet {
    position: absolute;
    bottom: 6px;
    transform: translateX(-50%);
    z-index: 4;
    pointer-events: none;
    transition: left 75ms steps(3);
  }

  .wave-banner {
    position: absolute;
    top: 14px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 7;
    padding: 4px 12px;
    background: #fde047;
    color: #231934;
    border: 3px solid var(--border);
    box-shadow: 2px 2px 0 var(--border);
    font-size: 0.88rem;
    font-weight: 700;
    white-space: nowrap;
    pointer-events: none;
  }

  .wave-banner.is-rush {
    background: #fb7185;
    color: #ffffff;
  }

  .controls-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
  }

  .ctrl-btn {
    padding: 11px;
    font-size: 0.96rem;
  }

  .result-overlay {
    position: absolute;
    inset: 0;
    z-index: 10;
    background: rgba(18, 14, 28, 0.55);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 14px;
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

  .record-badge {
    align-self: center;
    padding: 3px 8px;
    background: #fde047;
    color: #231934;
    border: 2px solid var(--border);
    font-size: 0.72rem;
    font-weight: 700;
  }

  .reward-line {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    font-weight: 700;
    color: #15803d;
  }

  .result-actions {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    margin-top: 2px;
  }
</style>
