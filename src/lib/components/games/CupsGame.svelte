<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { playPetVoice, playSfx, triggerHaptic } from '../../audio/sfx';
  import type { AnimationState } from '../../pixel/types';
  import { game } from '../../state/game.svelte';
  import PetSprite from '../PetSprite.svelte';
  import PixelIcon from '../PixelIcon.svelte';

  interface Props {
    onExit: () => void;
    onReplay: () => void;
  }

  let { onExit, onReplay }: Props = $props();

  const TOTAL_ROUNDS = 5;
  const ENERGY_COST = 8;

  interface RoundConfig {
    swaps: number;
    swapMs: number;
    gapMs: number;
    allowOuter: boolean;
    requireOuter: boolean;
    basePts: number;
    multiplier: number;
    prizeIcon: 'cake' | 'star';
    banner: string;
  }

  const ROUND_CONFIGS: readonly RoundConfig[] = [
    {
      swaps: 3,
      swapMs: 480,
      gapMs: 70,
      allowOuter: false,
      requireOuter: false,
      basePts: 15,
      multiplier: 1,
      prizeIcon: 'cake',
      banner: 'Rodada 1: memorize onde está o bolinho!'
    },
    {
      swaps: 4,
      swapMs: 420,
      gapMs: 70,
      allowOuter: true,
      requireOuter: true,
      basePts: 15,
      multiplier: 1,
      prizeIcon: 'cake',
      banner: 'Rodada 2: atenção aos saltos longos!'
    },
    {
      swaps: 5,
      swapMs: 370,
      gapMs: 65,
      allowOuter: true,
      requireOuter: false,
      basePts: 20,
      multiplier: 1,
      prizeIcon: 'star',
      banner: 'Rodada 3: Estrela Dourada (+20 pts)!'
    },
    {
      swaps: 6,
      swapMs: 330,
      gapMs: 60,
      allowOuter: true,
      requireOuter: false,
      basePts: 15,
      multiplier: 1,
      prizeIcon: 'cake',
      banner: 'Rodada 4: ritmo acelerado!'
    },
    {
      swaps: 7,
      swapMs: 300,
      gapMs: 60,
      allowOuter: true,
      requireOuter: false,
      basePts: 15,
      multiplier: 2,
      prizeIcon: 'cake',
      banner: 'RODADA FINAL x2! Olhos bem abertos!'
    }
  ];

  // cupId 0..2 -> visual slot 0..2
  let cupSlots = $state<[number, number, number]>([0, 1, 2]);
  let cupArcY = $state<[number, number, number]>([0, 0, 0]);
  let cupZ = $state<[number, number, number]>([2, 2, 2]);
  let swapDurationMs = $state(480);

  let prizeCupId = $state(1);
  let liftedCupId = $state<number | null>(1);
  let round = $state(1);
  let score = $state(0);
  let streak = $state(0);
  let phase = $state<'reveal' | 'shuffling' | 'pick' | 'result' | 'finished'>('reveal');
  let msg = $state(ROUND_CONFIGS[0].banner);
  let petAnim = $state<AnimationState>('idle');
  let petFlipX = $state(false);
  let isNewRecord = $state(false);

  let timers: ReturnType<typeof setTimeout>[] = [];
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
  }

  function buildSwapPlan(cfg: RoundConfig): [number, number][] {
    const pool: [number, number][] = cfg.allowOuter
      ? [
          [0, 1],
          [1, 2],
          [0, 2]
        ]
      : [
          [0, 1],
          [1, 2]
        ];

    const plan: [number, number][] = [];
    let lastKey = '';

    for (let i = 0; i < cfg.swaps; i++) {
      let pair = pool[Math.floor(Math.random() * pool.length)];
      if (`${pair[0]}-${pair[1]}` === lastKey) {
        pair = pool[(pool.indexOf(pair) + 1) % pool.length];
      }
      lastKey = `${pair[0]}-${pair[1]}`;
      plan.push(pair);
    }

    if (cfg.requireOuter && !plan.some(([a, b]) => a === 0 && b === 2)) {
      const insertAt = Math.min(plan.length - 1, Math.max(0, Math.floor(plan.length / 2)));
      plan[insertAt] = [0, 2];
    }

    return plan;
  }

  function startRound() {
    const cfg = ROUND_CONFIGS[round - 1] ?? ROUND_CONFIGS[0];
    prizeCupId = Math.floor(Math.random() * 3);
    liftedCupId = prizeCupId;
    cupArcY = [0, 0, 0];
    cupZ = [2, 2, 2];
    swapDurationMs = cfg.swapMs;
    phase = 'reveal';
    petAnim = 'idle';
    msg = cfg.banner;

    schedule(() => {
      liftedCupId = null;
      phase = 'shuffling';
      msg = round === TOTAL_ROUNDS ? 'RODADA FINAL x2! Embaralhando...' : 'Embaralhando...';
      runShuffles(cfg);
    }, 950);
  }

  function runShuffles(cfg: RoundConfig) {
    const plan = buildSwapPlan(cfg);
    const stepMs = cfg.swapMs + cfg.gapMs;
    const settleAt = Math.round(cfg.swapMs * 0.55);
    const initialDelay = 240;

    plan.forEach(([slotA, slotB], s) => {
      const startAt = initialDelay + s * stepMs;

      schedule(() => {
        const cupA = cupSlots.indexOf(slotA);
        const cupB = cupSlots.indexOf(slotB);
        if (cupA === -1 || cupB === -1) return;

        // Randomly decide which cup arcs in front (+10px, z=3) vs behind (-14px, z=1)
        const aInFront = s % 2 === 0;
        const nextArc: [number, number, number] = [0, 0, 0];
        const nextZ: [number, number, number] = [2, 2, 2];

        nextArc[cupA] = aInFront ? 10 : -14;
        nextArc[cupB] = aInFront ? -14 : 10;
        nextZ[cupA] = aInFront ? 3 : 1;
        nextZ[cupB] = aInFront ? 1 : 3;

        cupArcY = nextArc;
        cupZ = nextZ;

        const nextSlots: [number, number, number] = [...cupSlots];
        nextSlots[cupA] = slotB;
        nextSlots[cupB] = slotA;
        cupSlots = nextSlots;

        const midSlot = (slotA + slotB) / 2;
        if (midSlot < 1) {
          petFlipX = true;
        } else if (midSlot > 1) {
          petFlipX = false;
        } else {
          petFlipX = !petFlipX;
        }

        playSfx('shuffle', game.settings.soundEnabled);
      }, startAt);

      schedule(() => {
        cupArcY = [0, 0, 0];
      }, startAt + settleAt);

      schedule(() => {
        cupZ = [2, 2, 2];
      }, startAt + cfg.swapMs);
    });

    const finishAt = initialDelay + plan.length * stepMs + 140;
    schedule(() => {
      cupArcY = [0, 0, 0];
      cupZ = [2, 2, 2];
      petFlipX = false;
      phase = 'pick';
      msg =
        cfg.prizeIcon === 'star'
          ? 'Onde está a Estrela Dourada? Toque no copo!'
          : 'Onde está o bolinho? Toque no copo!';
    }, finishAt);
  }

  function pickCup(cupId: number) {
    if (phase !== 'pick') return;
    const cfg = ROUND_CONFIGS[round - 1] ?? ROUND_CONFIGS[0];
    liftedCupId = cupId;
    phase = 'result';

    if (cupId === prizeCupId) {
      streak += 1;
      const streakBonus = streak > 1 ? 3 : 0;
      const pts = (cfg.basePts + streakBonus) * cfg.multiplier;
      score += pts;
      petAnim = 'excited';
      msg =
        cfg.multiplier > 1
          ? `ACERTOU NA FINAL x2!! +${pts} pts!`
          : `Acertou!! +${pts} pts!`;
      playSfx('coin', game.settings.soundEnabled);
      if (game.pet) {
        const sp = game.pet.species;
        schedule(() => playPetVoice(sp, 'happy', game.settings.soundEnabled), 90);
      }
      triggerHaptic(16, game.settings.hapticsEnabled);
    } else {
      streak = 0;
      petAnim = 'shy';
      msg = 'Ops! Estava no outro copo!';
      playSfx('lose', game.settings.soundEnabled);
      if (game.pet) {
        const sp = game.pet.species;
        schedule(() => playPetVoice(sp, 'sad', game.settings.soundEnabled), 100);
      }
      triggerHaptic([25, 20], game.settings.hapticsEnabled);
      schedule(() => {
        liftedCupId = prizeCupId;
      }, 320);
    }

    schedule(() => {
      if (round >= TOTAL_ROUNDS) {
        phase = 'finished';
        petAnim = score >= 50 ? 'excited' : 'happy';
        if (!rewardClaimed) {
          rewardClaimed = true;
          const prevBest = game.save.highScores.cups ?? 0;
          isNewRecord = score > prevBest;
          const coins = Math.max(5, Math.min(36, Math.round(score * 0.35)));
          const xp = Math.max(8, Math.min(32, 8 + Math.round(score * 0.25)));
          game.applyMinigameReward({
            coins,
            xp,
            happiness: 13,
            energyCost: ENERGY_COST,
            gameId: 'cups',
            score
          });
        }
      } else {
        round += 1;
        startRound();
      }
    }, 1250);
  }

  onMount(() => {
    startRound();
  });

  onDestroy(() => {
    destroyed = true;
    clearTimers();
  });

  let activeCfg = $derived(ROUND_CONFIGS[round - 1] ?? ROUND_CONFIGS[0]);
  let earnedCoins = $derived(Math.max(5, Math.min(36, Math.round(score * 0.35))));
  let earnedXp = $derived(Math.max(8, Math.min(32, 8 + Math.round(score * 0.25))));
  let canReplay = $derived((game.pet?.stats.energy ?? 0) >= ENERGY_COST);
</script>

{#if game.pet}
  <div class="cups-game">
    <div class="cups-top pixel-box">
      <div class="top-left">
        <button
          type="button"
          class="pixel-btn mini-back-btn"
          onclick={onExit}
          aria-label="Sair do jogo"
        >
          <PixelIcon name="back" size={14} />
        </button>
        <span>Copos</span>
      </div>
      <span class="num-font">PTS {score}</span>
      <span class="round-chip num-font" class:is-final={round === TOTAL_ROUNDS}>
        R{round}/{TOTAL_ROUNDS}
      </span>
    </div>

    <div class="cups-stage pixel-box-soft">
      <div class="host-row">
        <PetSprite
          species={game.pet.species}
          paletteId={game.pet.paletteId}
          equipped={game.pet.equipped}
          animation={petAnim}
          flipX={petFlipX}
          size={76}
        />
        {#if round === TOTAL_ROUNDS && phase !== 'finished'}
          <span class="final-badge num-font">RODADA FINAL x2!</span>
        {:else if activeCfg.prizeIcon === 'star' && phase !== 'finished'}
          <span class="star-badge num-font">ESTRELA +20 PTS</span>
        {/if}
        <p class="cups-msg">{msg}</p>
      </div>

      <div class="cups-arena">
        {#each [0, 1, 2] as cupId (cupId)}
          {@const slot = cupSlots[cupId]}
          {@const arcY = cupArcY[cupId]}
          {@const zIndex = cupZ[cupId]}
          {@const lifted = liftedCupId === cupId}
          {@const arcTransitionMs = Math.max(120, Math.round(swapDurationMs * 0.48))}
          <div
            class="cup-slot"
            style={`left: ${slot * 33.33 + 16.66}%; transform: translate(-50%, ${arcY}px); z-index: ${zIndex}; transition: left ${swapDurationMs}ms ease-in-out, transform ${arcTransitionMs}ms ease-in-out;`}
          >
            {#if cupId === prizeCupId && lifted}
              <div class="prize-item">
                <PixelIcon name={activeCfg.prizeIcon} size={28} />
              </div>
            {/if}

            <button
              type="button"
              class={`cup-btn ${lifted ? 'is-lifted' : ''}`}
              disabled={phase !== 'pick'}
              onclick={() => pickCup(cupId)}
              aria-label={`Escolher copo ${slot + 1}`}
            >
              <PixelIcon name="shellCup" size={48} />
            </button>
          </div>
        {/each}
      </div>
    </div>

    {#if phase === 'finished'}
      <div class="done-box pixel-box">
        {#if isNewRecord && score > 0}
          <span class="record-badge num-font">★ NOVO RECORDE!</span>
        {/if}
        <strong>Fim dos Copos! {score} pontos!</strong>
        <span>+{earnedCoins} moedas · +{earnedXp} XP · +13 alegria</span>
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
  .cups-game {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .cups-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 6px 10px;
    font-weight: 700;
    font-size: 0.86rem;
    gap: 8px;
  }

  .top-left {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .mini-back-btn {
    padding: 4px 7px;
    min-height: 28px;
  }

  .round-chip {
    padding: 2px 6px;
    background: var(--bg-soft);
    border: 2px solid var(--border);
    font-size: 0.76rem;
  }

  .round-chip.is-final {
    background: #fef08a;
  }

  .cups-stage {
    flex: 1;
    min-height: 0;
    padding: 10px 12px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }

  .host-row {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 5px;
  }

  .final-badge,
  .star-badge {
    padding: 2px 8px;
    background: #fef08a;
    border: 2px solid var(--border);
    font-size: 0.72rem;
    font-weight: 700;
  }

  .cups-msg {
    margin: 0;
    font-weight: 700;
    text-align: center;
    font-size: 0.9rem;
  }

  .cups-arena {
    position: relative;
    height: 120px;
    margin-bottom: 6px;
  }

  .cup-slot {
    position: absolute;
    bottom: 14px;
    width: 68px;
    height: 88px;
    display: flex;
    align-items: flex-end;
    justify-content: center;
  }

  .prize-item {
    position: absolute;
    bottom: 4px;
    z-index: 1;
  }

  .cup-btn {
    position: relative;
    z-index: 2;
    background: transparent;
    border: none;
    padding: 4px;
    cursor: pointer;
    transition: transform 200ms steps(4);
  }

  .cup-btn:disabled {
    cursor: default;
  }

  .cup-btn.is-lifted {
    transform: translateY(-34px);
  }

  .done-box {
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
