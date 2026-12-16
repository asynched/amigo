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

  const ENERGY_COST = 10;

  interface HoleSlot {
    kind: 'empty' | 'apple' | 'star' | 'coin' | 'bomb';
    ttl: number;
  }

  interface HolePop {
    id: number;
    text: string;
    tone: 'good' | 'bonus' | 'bad';
  }

  const EMPTY_HOLES: HoleSlot[] = Array.from({ length: 9 }, () => ({ kind: 'empty', ttl: 0 }));

  let holes = $state<HoleSlot[]>(EMPTY_HOLES.map((h) => ({ ...h })));
  let holePops = $state<(HolePop | null)[]>(Array(9).fill(null));
  let score = $state(0);
  let streak = $state(0);
  let timeLeft = $state(25);
  let finished = $state(false);
  let isNewRecord = $state(false);
  let readyBanner = $state(true);
  let phaseBanner = $state<string | null>(null);
  let gridShake = $state(false);
  let petAnimState = $state<'idle' | 'happy' | 'excited' | 'sad'>('idle');

  const lastTappedAt: number[] = Array(9).fill(0);
  let loopTimer: ReturnType<typeof setInterval> | null = null;
  let readyTimer: ReturnType<typeof setTimeout> | null = null;
  let clockTimer: ReturnType<typeof setInterval> | null = null;
  let exprTimer: ReturnType<typeof setTimeout> | null = null;
  let shakeTimer: ReturnType<typeof setTimeout> | null = null;
  let bannerTimer: ReturnType<typeof setTimeout> | null = null;
  const popTimers = new Map<number, ReturnType<typeof setTimeout>>();

  let rewardClaimed = false;
  let unmounted = false;
  let spawnCounter = 0;
  let nextPopId = 1;
  let feverAnnounced = false;

  let multiplier = $derived(streak >= 10 ? 2 : streak >= 5 ? 1.5 : 1);

  function flashPet(anim: 'happy' | 'excited' | 'sad') {
    petAnimState = anim;
    if (exprTimer) clearTimeout(exprTimer);
    exprTimer = setTimeout(() => {
      if (!unmounted) petAnimState = 'idle';
    }, 520);
  }

  function showHolePop(idx: number, text: string, tone: HolePop['tone']) {
    const prev = popTimers.get(idx);
    if (prev) clearTimeout(prev);

    const id = nextPopId++;
    holePops = holePops.map((p, i) => (i === idx ? { id, text, tone } : p));
    const t = setTimeout(() => {
      popTimers.delete(idx);
      if (!unmounted) {
        holePops = holePops.map((p, i) => (i === idx && p?.id === id ? null : p));
      }
    }, 520);
    popTimers.set(idx, t);
  }

  function triggerGridShake() {
    gridShake = true;
    if (shakeTimer) clearTimeout(shakeTimer);
    shakeTimer = setTimeout(() => {
      if (!unmounted) gridShake = false;
    }, 280);
  }

  function endGame() {
    if (finished || unmounted) return;
    finished = true;
    if (loopTimer) {
      clearInterval(loopTimer);
      loopTimer = null;
    }
    if (clockTimer) {
      clearInterval(clockTimer);
      clockTimer = null;
    }
    if (!rewardClaimed) {
      rewardClaimed = true;
      const prevBest = game.save.highScores.whack ?? 0;
      isNewRecord = score > prevBest;

      const coins = Math.max(4, Math.min(38, Math.round(score * 0.55)));
      const xp = Math.max(8, Math.min(34, 8 + Math.round(score * 0.4)));
      game.applyMinigameReward({
        coins,
        xp,
        happiness: 14,
        energyCost: ENERGY_COST,
        gameId: 'whack',
        score
      });

      if (game.pet) {
        playPetVoice(game.pet.species, 'happy', game.settings.soundEnabled);
      }
    }
  }

  function tapHole(idx: number) {
    if (finished || readyBanner || unmounted) return;
    const now = Date.now();
    lastTappedAt[idx] = now;

    const slot = holes[idx];
    if (!slot || slot.kind === 'empty') return;

    const kind = slot.kind;
    holes = holes.map((h, i) => (i === idx ? { kind: 'empty', ttl: 0 } : h));

    if (kind === 'bomb') {
      score = Math.max(0, score - 4);
      streak = 0;
      showHolePop(idx, '-4', 'bad');
      triggerGridShake();
      playSfx('hurt', game.settings.soundEnabled);
      triggerHaptic([30, 20], game.settings.hapticsEnabled);
      flashPet('sad');
    } else {
      const base = kind === 'coin' ? 5 : kind === 'star' ? 4 : 2;
      streak += 1;
      const mult = streak >= 10 ? 2 : streak >= 5 ? 1.5 : 1;
      const gained = Math.round(base * mult);
      score += gained;
      showHolePop(
        idx,
        mult > 1 ? `+${gained} x${mult}` : `+${gained}`,
        mult > 1 || kind === 'coin' ? 'bonus' : 'good'
      );
      playComboSfx(streak, game.settings.soundEnabled);
      triggerHaptic(12, game.settings.hapticsEnabled);
      flashPet(kind === 'coin' || streak >= 5 ? 'excited' : 'happy');
    }
  }

  function spawnOne(updated: HoleSlot[], phase: 1 | 2 | 3) {
    const freeIndices = updated
      .map((h, i) => (h.kind === 'empty' ? i : -1))
      .filter((i) => i >= 0);

    if (freeIndices.length === 0) return;
    const pickIdx = freeIndices[Math.floor(Math.random() * freeIndices.length)];

    const now = Date.now();
    const bombSafe = now - lastTappedAt[pickIdx] >= 600;
    const bombChance = phase === 1 ? 0.14 : phase === 2 ? 0.2 : 0.22;

    const roll = Math.random();
    let kind: HoleSlot['kind'];
    if (bombSafe && roll < bombChance) {
      kind = 'bomb';
    } else if (phase === 1) {
      kind = roll < 0.62 ? 'apple' : 'star';
    } else if (phase === 2) {
      kind = roll < 0.48 ? 'apple' : roll < 0.8 ? 'star' : 'coin';
    } else {
      kind = roll < 0.36 ? 'apple' : roll < 0.72 ? 'star' : 'coin';
    }

    const ttl = phase === 1 ? 9 : phase === 2 ? 7 : 6;
    updated[pickIdx] = { kind, ttl };
  }

  function startRoundLoops() {
    if (unmounted || finished) return;

    clockTimer = setInterval(() => {
      if (finished || unmounted) return;
      timeLeft -= 1;
      if (timeLeft === 7 && !feverAnnounced) {
        feverAnnounced = true;
        phaseBanner = 'FEBRE DE ESTRELAS!';
        playSfx('play', game.settings.soundEnabled);
        if (bannerTimer) clearTimeout(bannerTimer);
        bannerTimer = setTimeout(() => {
          if (!unmounted) phaseBanner = null;
        }, 1500);
      }
      if (timeLeft <= 0) {
        timeLeft = 0;
        endGame();
      }
    }, 1000);

    loopTimer = setInterval(() => {
      if (finished || unmounted) return;
      spawnCounter += 1;

      const updated: HoleSlot[] = holes.map((h) =>
        h.kind === 'empty'
          ? h
          : h.ttl <= 1
            ? { kind: 'empty', ttl: 0 }
            : { ...h, ttl: h.ttl - 1 }
      );

      const phase: 1 | 2 | 3 = timeLeft > 16 ? 1 : timeLeft > 7 ? 2 : 3;
      const maxActive = phase === 1 ? 2 : phase === 2 ? 3 : 4;
      const pace = phase === 1 ? 4 : phase === 2 ? 3 : 2;

      if (spawnCounter % pace === 0) {
        const activeCount = updated.filter((h) => h.kind !== 'empty').length;
        if (activeCount < maxActive) {
          spawnOne(updated, phase);
          if (phase === 3 && activeCount + 1 < maxActive && Math.random() < 0.55) {
            spawnOne(updated, phase);
          }
        }
      }

      holes = updated;
    }, 150);
  }

  onMount(() => {
    if (typeof window === 'undefined') return;
    readyTimer = setTimeout(() => {
      if (unmounted) return;
      readyBanner = false;
      startRoundLoops();
    }, 700);
  });

  onDestroy(() => {
    unmounted = true;
    if (readyTimer) clearTimeout(readyTimer);
    if (loopTimer) clearInterval(loopTimer);
    if (clockTimer) clearInterval(clockTimer);
    if (exprTimer) clearTimeout(exprTimer);
    if (shakeTimer) clearTimeout(shakeTimer);
    if (bannerTimer) clearTimeout(bannerTimer);
    for (const t of popTimers.values()) clearTimeout(t);
    popTimers.clear();
  });

  function iconFor(kind: HoleSlot['kind']): PixelIconId {
    if (kind === 'bomb') return 'bomb';
    if (kind === 'coin') return 'coin';
    if (kind === 'star') return 'star';
    return 'apple';
  }

  let petAnim = $derived<AnimationState>(finished ? 'happy' : petAnimState);
  let earnedCoins = $derived(Math.max(4, Math.min(38, Math.round(score * 0.55))));
  let canReplay = $derived((game.pet?.stats.energy ?? 0) >= ENERGY_COST);
</script>

{#if game.pet}
  <div class="whack-game">
    <div class="game-top pixel-box">
      <button
        type="button"
        class="pixel-btn mini-back-btn"
        onclick={onExit}
        aria-label="Sair do jogo"
      >
        <PixelIcon name="back" size={14} />
      </button>
      <div class="pet-mini">
        <PetSprite
          species={game.pet.species}
          paletteId={game.pet.paletteId}
          equipped={game.pet.equipped}
          animation={petAnim}
          size={34}
        />
        <span class="num-font">PTS {score}</span>
      </div>
      <span class={`streak-tag num-font ${multiplier > 1 ? 'is-hot' : ''}`}>
        {streak}x ({multiplier === 1.5 ? '1.5' : multiplier}x)
      </span>
      <span class={`num-font ${timeLeft <= 7 ? 'time-fever' : ''}`}>{timeLeft}s</span>
    </div>

    <div class={`whack-stage pixel-box-soft ${gridShake ? 'is-shaking' : ''}`}>
      <div class="whack-grid">
        {#each holes as slot, idx (idx)}
          {@const pop = holePops[idx]}
          <button
            type="button"
            class={`hole-btn pixel-btn ${
              slot.kind !== 'empty'
                ? slot.kind === 'bomb'
                  ? 'is-bomb'
                  : `is-target ${slot.ttl <= 2 ? 'is-expiring' : ''}`
                : ''
            }`}
            onclick={() => tapHole(idx)}
            disabled={finished}
            aria-label={slot.kind === 'empty' ? 'Buraco vazio' : slot.kind}
          >
            {#if slot.kind !== 'empty'}
              <PixelIcon name={iconFor(slot.kind)} size={32} />
            {:else}
              <span class="hole-dot"></span>
            {/if}

            {#if pop}
              <span class={`hole-pop num-font tone-${pop.tone}`}>{pop.text}</span>
            {/if}
          </button>
        {/each}
      </div>

      {#if readyBanner}
        <div class="wave-banner num-font">PRONTO!</div>
      {:else if phaseBanner}
        <div class="wave-banner is-fever num-font">{phaseBanner}</div>
      {/if}

      {#if finished}
        <div class="result-overlay">
          <div class="result-card pixel-box">
            {#if isNewRecord && score > 0}
              <div class="record-badge num-font">★ NOVO RECORDE!</div>
            {/if}
            <h3>Tempo Esgotado!</h3>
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

    <p class="hint-line">Toque nas frutas, estrelas e moedas — evite as bombas!</p>
  </div>
{/if}

<style>
  .whack-game {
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
    font-size: 0.82rem;
  }

  .mini-back-btn {
    padding: 4px 6px;
    min-width: 28px;
    min-height: 28px;
    box-shadow: 0 2px 0 var(--border);
  }

  .pet-mini {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .streak-tag {
    padding: 2px 6px;
    background: #fef9c3;
    border: 2px solid var(--border);
    font-size: 0.68rem;
  }

  .streak-tag.is-hot {
    background: #fde047;
  }

  .time-fever {
    color: #dc2626;
  }

  .whack-stage {
    position: relative;
    flex: 1;
    min-height: 220px;
    padding: 10px;
    display: flex;
    overflow: hidden;
  }

  .whack-stage.is-shaking {
    animation: grid-shake 260ms steps(4);
  }

  @keyframes grid-shake {
    0%,
    100% {
      transform: translate(0, 0);
    }
    25% {
      transform: translate(-5px, 2px);
    }
    50% {
      transform: translate(5px, -2px);
    }
    75% {
      transform: translate(-3px, -2px);
    }
  }

  .whack-grid {
    flex: 1;
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;
  }

  .hole-btn {
    position: relative;
    min-height: 66px;
    background: #d6c8a8;
  }

  .hole-btn.is-target {
    background: #fef9c3;
  }

  .hole-btn.is-expiring {
    animation: target-blink 160ms steps(2) infinite;
  }

  @keyframes target-blink {
    0%,
    100% {
      opacity: 1;
    }
    50% {
      opacity: 0.42;
    }
  }

  .hole-btn.is-bomb {
    background: #fecaca;
    border-color: #b91c1c;
    box-shadow: 0 3px 0 #7f1d1d, 0 0 0 2px rgba(239, 68, 68, 0.45);
    animation: bomb-jitter 180ms steps(2) infinite;
  }

  @keyframes bomb-jitter {
    0%,
    100% {
      transform: translateX(0);
    }
    50% {
      transform: translateX(2px);
    }
  }

  .hole-dot {
    width: 24px;
    height: 10px;
    background: #9a8868;
    border: 2px solid var(--border);
  }

  .hole-pop {
    position: absolute;
    top: 4px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 4;
    font-size: 0.78rem;
    font-weight: 700;
    text-shadow: 1px 1px 0 #ffffff, -1px -1px 0 #ffffff;
    pointer-events: none;
    white-space: nowrap;
    animation: pixel-float-up 500ms steps(5) forwards;
  }

  .tone-good {
    color: #15803d;
  }

  .tone-bonus {
    color: #b45309;
  }

  .tone-bad {
    color: #dc2626;
  }

  .wave-banner {
    position: absolute;
    top: 12px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 7;
    padding: 4px 12px;
    background: #fde047;
    color: #231934;
    border: 3px solid var(--border);
    box-shadow: 2px 2px 0 var(--border);
    font-size: 0.86rem;
    font-weight: 700;
    white-space: nowrap;
    pointer-events: none;
  }

  .wave-banner.is-fever {
    background: #fb7185;
    color: #ffffff;
  }

  .hint-line {
    margin: 0;
    text-align: center;
    font-size: 0.78rem;
    color: var(--ink-muted);
    font-weight: 700;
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
