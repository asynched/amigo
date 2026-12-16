<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { playPetVoice, playSfx, triggerHaptic } from '../../audio/sfx';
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
  const PET_X = 18; // % from left
  const JUMP_VELOCITY = 265; // px/s
  const GRAVITY = 560; // px/s^2
  const JUMP_BUFFER_MS = 0.12; // 120ms

  interface RunnerEntity {
    id: number;
    x: number; // % from left
    y: number; // bottom offset px above ground
    kind: 'obstacle' | 'star' | 'apple';
    icon: PixelIconId;
  }

  interface ScorePop {
    id: number;
    x: number;
    y: number;
    text: string;
    tone: 'good' | 'star' | 'bad';
  }

  interface ChunkDef {
    entities: { dx: number; y: number; kind: RunnerEntity['kind']; icon: PixelIconId }[];
    gapAfter: number;
  }

  const PHASE1_CHUNKS: ChunkDef[] = [
    // Arc Guide: 1 boot + star overhead at jump apex + trailing apple
    {
      entities: [
        { dx: 0, y: 12, kind: 'obstacle', icon: 'boot' },
        { dx: 0, y: 56, kind: 'star', icon: 'star' },
        { dx: 24, y: 16, kind: 'apple', icon: 'apple' }
      ],
      gapAfter: 48
    },
    // Low Dash: 2 ground apples then spaced boot
    {
      entities: [
        { dx: 0, y: 16, kind: 'apple', icon: 'apple' },
        { dx: 14, y: 16, kind: 'apple', icon: 'apple' },
        { dx: 38, y: 12, kind: 'obstacle', icon: 'boot' },
        { dx: 38, y: 56, kind: 'star', icon: 'star' }
      ],
      gapAfter: 50
    },
    // Easy Hop: apple -> star arc -> apple
    {
      entities: [
        { dx: 0, y: 16, kind: 'apple', icon: 'apple' },
        { dx: 18, y: 52, kind: 'star', icon: 'star' },
        { dx: 34, y: 16, kind: 'apple', icon: 'apple' }
      ],
      gapAfter: 44
    }
  ];

  const PHASE2_CHUNKS: ChunkDef[] = [
    // Double Hop: 2 well-spaced boots with stars above
    {
      entities: [
        { dx: 0, y: 12, kind: 'obstacle', icon: 'boot' },
        { dx: 0, y: 58, kind: 'star', icon: 'star' },
        { dx: 56, y: 12, kind: 'obstacle', icon: 'boot' },
        { dx: 56, y: 58, kind: 'star', icon: 'star' }
      ],
      gapAfter: 54
    },
    // Bonus Arc: 3 stars in high arc + ground apple
    {
      entities: [
        { dx: 0, y: 44, kind: 'star', icon: 'star' },
        { dx: 14, y: 60, kind: 'star', icon: 'star' },
        { dx: 28, y: 44, kind: 'star', icon: 'star' },
        { dx: 14, y: 14, kind: 'apple', icon: 'apple' }
      ],
      gapAfter: 46
    },
    // Dash & Leap
    {
      entities: [
        { dx: 0, y: 16, kind: 'apple', icon: 'apple' },
        { dx: 13, y: 16, kind: 'apple', icon: 'apple' },
        { dx: 36, y: 12, kind: 'obstacle', icon: 'boot' },
        { dx: 36, y: 58, kind: 'star', icon: 'star' },
        { dx: 56, y: 16, kind: 'apple', icon: 'apple' }
      ],
      gapAfter: 48
    }
  ];

  const PHASE3_CHUNKS: ChunkDef[] = [
    // Turbo Double
    {
      entities: [
        { dx: 0, y: 12, kind: 'obstacle', icon: 'boot' },
        { dx: 0, y: 58, kind: 'star', icon: 'star' },
        { dx: 32, y: 16, kind: 'apple', icon: 'apple' },
        { dx: 64, y: 12, kind: 'obstacle', icon: 'boot' },
        { dx: 64, y: 58, kind: 'star', icon: 'star' }
      ],
      gapAfter: 58
    },
    // Star Rush
    {
      entities: [
        { dx: 0, y: 12, kind: 'obstacle', icon: 'boot' },
        { dx: 0, y: 56, kind: 'star', icon: 'star' },
        { dx: 16, y: 62, kind: 'star', icon: 'star' },
        { dx: 32, y: 52, kind: 'star', icon: 'star' },
        { dx: 52, y: 16, kind: 'apple', icon: 'apple' }
      ],
      gapAfter: 54
    },
    // Apple Sprint + Hurdle
    {
      entities: [
        { dx: 0, y: 16, kind: 'apple', icon: 'apple' },
        { dx: 12, y: 16, kind: 'apple', icon: 'apple' },
        { dx: 24, y: 16, kind: 'apple', icon: 'apple' },
        { dx: 50, y: 12, kind: 'obstacle', icon: 'boot' },
        { dx: 50, y: 58, kind: 'star', icon: 'star' }
      ],
      gapAfter: 54
    }
  ];

  let petY = $state(0);
  let velocityY = 0;
  let jumpBufferTimer = 0;
  let lives = $state(3);
  let score = $state(0);
  let timeLeft = $state(30);
  let finished = $state(false);
  let isNewRecord = $state(false);
  let entities = $state<RunnerEntity[]>([]);
  let pops = $state<ScorePop[]>([]);
  let readyBanner = $state(true);
  let phaseBanner = $state<string | null>(null);
  let hurtFlash = $state(false);
  let invulnBlink = $state(false);
  let groundOffset = $state(0);
  let clouds = $state([
    { id: 1, x: 18, y: 18, w: 34, speed: 5 },
    { id: 2, x: 64, y: 34, w: 42, speed: 3.4 },
    { id: 3, x: 92, y: 14, w: 28, speed: 4.2 }
  ]);

  let nextId = 1;
  let popId = 1;
  let readyTimer = 0.8;
  let secondAcc = 0;
  let spawnDistLeft = 8;
  let invulnTimer = 0;
  let hurtTimer = 0;
  let phaseBannerTimer = 0;
  let turboAnnounced = false;
  let lastChunkIdx = -1;
  let rewardClaimed = false;
  let unmounted = false;
  let rafId: number | null = null;
  let lastFrameMs = 0;
  const popTimers = new Set<ReturnType<typeof setTimeout>>();

  function addPop(x: number, y: number, text: string, tone: ScorePop['tone']) {
    const id = popId++;
    pops = [...pops, { id, x, y, text, tone }];
    const timer = setTimeout(() => {
      popTimers.delete(timer);
      if (!unmounted) {
        pops = pops.filter((p) => p.id !== id);
      }
    }, 620);
    popTimers.add(timer);
  }

  function executeJump() {
    velocityY = JUMP_VELOCITY;
    petY = Math.max(petY, 1);
    jumpBufferTimer = 0;
    playSfx('jump', game.settings.soundEnabled);
    triggerHaptic(10, game.settings.hapticsEnabled);
  }

  function requestJump() {
    if (finished || unmounted) return;
    if (petY <= 2 && velocityY <= 0) {
      executeJump();
    } else {
      // 120ms input buffer so tapping slightly before landing triggers jump immediately
      jumpBufferTimer = JUMP_BUFFER_MS;
    }
  }

  function handlePointerJump(e: PointerEvent) {
    e.preventDefault();
    requestJump();
  }

  function handleButtonClick(e: MouseEvent) {
    // Pointer taps already fire onpointerdown; detail === 0 indicates keyboard activation
    if (e.detail === 0) {
      requestJump();
    }
  }

  function handleKey(e: KeyboardEvent) {
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
      e.preventDefault();
      requestJump();
    }
  }

  function spawnNextChunk() {
    const pool =
      timeLeft > 20 ? PHASE1_CHUNKS : timeLeft > 10 ? PHASE2_CHUNKS : PHASE3_CHUNKS;
    let idx = Math.floor(Math.random() * pool.length);
    if (pool.length > 1 && idx === lastChunkIdx) {
      idx = (idx + 1) % pool.length;
    }
    lastChunkIdx = idx;
    const chunk = pool[idx];

    let maxDx = 0;
    const spawned: RunnerEntity[] = [];
    for (const item of chunk.entities) {
      if (item.dx > maxDx) maxDx = item.dx;
      spawned.push({
        id: nextId++,
        x: 106 + item.dx,
        y: item.y,
        kind: item.kind,
        icon: item.icon
      });
    }
    entities = [...entities, ...spawned];
    spawnDistLeft = maxDx + chunk.gapAfter;
  }

  function endGame() {
    if (finished || unmounted) return;
    finished = true;
    if (rafId !== null && typeof window !== 'undefined') {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (!rewardClaimed) {
      rewardClaimed = true;
      const prevBest = game.save.highScores.runner ?? 0;
      isNewRecord = score > prevBest;

      const coins = Math.max(5, Math.min(42, Math.round(score * 0.65)));
      const xp = Math.max(10, Math.min(36, 8 + Math.round(score * 0.5)));
      game.applyMinigameReward({
        coins,
        xp,
        happiness: 15,
        energyCost: ENERGY_COST,
        gameId: 'runner',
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

    // Ready beat (0.8s)
    if (readyTimer > 0) {
      readyTimer = Math.max(0, readyTimer - dt);
      if (readyTimer === 0) {
        readyBanner = false;
      }
    } else {
      // Active countdown & survival points
      secondAcc += dt;
      if (secondAcc >= 1) {
        secondAcc -= 1;
        timeLeft = Math.max(0, timeLeft - 1);
        score += 1;
        if (timeLeft === 10 && !turboAnnounced) {
          turboAnnounced = true;
          phaseBanner = 'TURBO FINAL!';
          phaseBannerTimer = 1.6;
          playSfx('play', game.settings.soundEnabled);
        }
        if (timeLeft <= 0) {
          endGame();
          return;
        }
      }
    }

    if (phaseBannerTimer > 0) {
      phaseBannerTimer = Math.max(0, phaseBannerTimer - dt);
      if (phaseBannerTimer === 0) phaseBanner = null;
    }

    // Invulnerability & hurt timers
    if (invulnTimer > 0) {
      invulnTimer = Math.max(0, invulnTimer - dt);
      invulnBlink = invulnTimer > 0 && Math.floor(invulnTimer * 16) % 2 === 0;
    } else {
      invulnBlink = false;
    }
    if (hurtTimer > 0) {
      hurtTimer = Math.max(0, hurtTimer - dt);
      hurtFlash = hurtTimer > 0;
    }

    // Jump buffer countdown
    if (jumpBufferTimer > 0) {
      jumpBufferTimer = Math.max(0, jumpBufferTimer - dt);
    }

    // Jump physics
    if (petY > 0 || velocityY !== 0) {
      petY += velocityY * dt;
      velocityY -= GRAVITY * dt;
      if (petY <= 0) {
        petY = 0;
        velocityY = 0;
        if (jumpBufferTimer > 0) {
          executeJump();
        }
      }
    }

    // Phase-based scroll speed (% per second)
    const speed =
      timeLeft > 20
        ? 44 + (30 - timeLeft) * 0.6
        : timeLeft > 10
          ? 56 + (20 - timeLeft) * 0.8
          : 70 + (10 - timeLeft) * 0.9;

    // Ground notch & cloud parallax
    groundOffset = (groundOffset + speed * 3.1 * dt) % 32;
    clouds = clouds.map((c) => {
      const nx = c.x - c.speed * dt;
      return nx < -18 ? { ...c, x: 112 } : { ...c, x: nx };
    });

    // Spawn chunks once ready beat ends
    if (readyTimer <= 0) {
      spawnDistLeft -= speed * dt;
      if (spawnDistLeft <= 0) {
        spawnNextChunk();
      }
    }

    // Update entities & check asymmetric hitboxes
    const nextList: RunnerEntity[] = [];
    for (const ent of entities) {
      const nx = ent.x - speed * dt;

      const isObstacle = ent.kind === 'obstacle';
      // Obstacles: smaller forgiving core hitbox; pickups: ~125% generous hitbox
      const hitX = isObstacle ? Math.abs(nx - PET_X) < 4.5 : Math.abs(nx - PET_X) < 7.8;
      const hitY = isObstacle
        ? Math.abs(petY + 12 - ent.y) < 15
        : Math.abs(petY + 16 - ent.y) < 28;

      if (hitX && hitY) {
        if (isObstacle) {
          if (invulnTimer <= 0) {
            lives -= 1;
            invulnTimer = 1.0;
            hurtTimer = 0.35;
            hurtFlash = true;
            addPop(PET_X, 56 + petY, '-1 ❤', 'bad');
            playSfx('hurt', game.settings.soundEnabled);
            triggerHaptic([30, 20], game.settings.hapticsEnabled);
            if (lives <= 0) {
              endGame();
              return;
            }
          } else {
            // Keep obstacle passing smoothly during i-frames
            if (nx > -12) nextList.push({ ...ent, x: nx });
          }
        } else {
          const pts = ent.kind === 'star' ? 5 : 3;
          score += pts;
          addPop(nx, 44 + ent.y, `+${pts}`, ent.kind === 'star' ? 'star' : 'good');
          playSfx('coin', game.settings.soundEnabled);
          triggerHaptic(12, game.settings.hapticsEnabled);
        }
        continue;
      }

      if (nx > -12) {
        nextList.push({ ...ent, x: nx });
      }
    }
    entities = nextList;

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

  let petAnim = $derived<AnimationState>(
    finished ? 'happy' : hurtFlash ? 'sad' : petY > 8 ? 'play' : 'walk'
  );
  let earnedCoins = $derived(Math.max(5, Math.min(42, Math.round(score * 0.65))));
  let canReplay = $derived((game.pet?.stats.energy ?? 0) >= ENERGY_COST);
</script>

{#if game.pet}
  <div class="runner-game">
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
      <div class="num-font">PTS {score}</div>
      <div class={`num-font ${timeLeft <= 10 ? 'time-turbo' : ''}`}>{timeLeft}s</div>
    </div>

    <div class="arena-wrap pixel-box">
      <button
        type="button"
        class={`arena ${hurtFlash ? 'is-hurt' : ''} ${timeLeft <= 10 ? 'is-turbo' : ''}`}
        onpointerdown={handlePointerJump}
        onclick={handleButtonClick}
        aria-label="Toque para pular"
      >
        {#each clouds as cl (cl.id)}
          <div
            class="pixel-cloud"
            style={`left: ${cl.x}%; top: ${cl.y}px; width: ${cl.w}px;`}
          ></div>
        {/each}

        <div
          class="ground-strip"
          style={`--ground-x: -${groundOffset.toFixed(1)}px;`}
        ></div>

        {#each entities as ent (ent.id)}
          <div
            class={`runner-ent ${ent.kind === 'star' ? 'is-star' : ''}`}
            style={`left: ${ent.x}%; bottom: ${36 + ent.y}px;`}
          >
            <PixelIcon name={ent.icon} size={24} />
          </div>
        {/each}

        {#each pops as pop (pop.id)}
          <span
            class={`score-pop num-font tone-${pop.tone}`}
            style={`left: ${pop.x}%; bottom: ${pop.y}px;`}
          >
            {pop.text}
          </span>
        {/each}

        <div
          class={`runner-pet ${invulnBlink ? 'is-blink' : ''}`}
          style={`left: ${PET_X}%; bottom: ${32 + petY}px;`}
        >
          <PetSprite
            species={game.pet.species}
            paletteId={game.pet.paletteId}
            equipped={game.pet.equipped}
            animation={petAnim}
            size={52}
          />
        </div>

        {#if readyBanner}
          <div class="phase-banner num-font">PRONTO!</div>
        {:else if phaseBanner}
          <div class="phase-banner is-turbo-banner num-font">{phaseBanner}</div>
        {/if}
      </button>

      {#if finished}
        <div class="result-overlay">
          <div class="result-card pixel-box">
            {#if isNewRecord && score > 0}
              <div class="record-badge num-font">★ NOVO RECORDE!</div>
            {/if}
            <h3>Fim da Corrida!</h3>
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

    <button
      type="button"
      class="pixel-btn pixel-btn-primary jump-btn"
      onpointerdown={handlePointerJump}
      onclick={handleButtonClick}
      disabled={finished}
    >
      ▲ PULAR!
    </button>
  </div>
{/if}

<style>
  .runner-game {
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

  .time-turbo {
    color: #dc2626;
  }

  .arena-wrap {
    position: relative;
    flex: 1;
    min-height: 220px;
    overflow: hidden;
    display: flex;
  }

  .arena {
    position: relative;
    width: 100%;
    height: 100%;
    border: none;
    padding: 0;
    background: linear-gradient(180deg, #7dd3fc 0%, #e0f2fe 100%);
    overflow: hidden;
    cursor: pointer;
    touch-action: manipulation;
  }

  .arena.is-turbo {
    background: linear-gradient(180deg, #fdba74 0%, #fef3c7 100%);
  }

  .arena.is-hurt {
    background: #fecaca;
  }

  .pixel-cloud {
    position: absolute;
    height: 12px;
    background: rgba(255, 255, 255, 0.88);
    box-shadow:
      6px -6px 0 0 rgba(255, 255, 255, 0.88),
      -6px 2px 0 0 rgba(255, 255, 255, 0.65);
    pointer-events: none;
    z-index: 1;
  }

  .ground-strip {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 36px;
    background-color: #4ade80;
    background-image:
      repeating-linear-gradient(
        90deg,
        #16a34a 0 6px,
        transparent 6px 32px
      ),
      repeating-linear-gradient(
        90deg,
        #86efac 0 4px,
        transparent 4px 16px
      );
    background-size: 32px 6px, 16px 4px;
    background-position: var(--ground-x, 0px) 0, var(--ground-x, 0px) 14px;
    background-repeat: repeat-x;
    border-top: 4px solid #15803d;
    pointer-events: none;
  }

  .runner-pet {
    position: absolute;
    transform: translateX(-50%);
    z-index: 4;
    pointer-events: none;
  }

  .runner-pet.is-blink {
    opacity: 0.35;
  }

  .runner-ent {
    position: absolute;
    transform: translate(-50%, 0);
    z-index: 3;
    pointer-events: none;
  }

  .runner-ent.is-star {
    filter: drop-shadow(0 0 4px rgba(250, 204, 21, 0.75));
  }

  .score-pop {
    position: absolute;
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

  .tone-star {
    color: #ca8a04;
  }

  .tone-bad {
    color: #dc2626;
  }

  .phase-banner {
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
    font-size: 0.92rem;
    font-weight: 700;
    pointer-events: none;
  }

  .is-turbo-banner {
    background: #fb7185;
    color: #ffffff;
  }

  .jump-btn {
    padding: 11px;
    font-size: 1.02rem;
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
