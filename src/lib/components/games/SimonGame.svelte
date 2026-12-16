<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { playPetVoice, playSfx, triggerHaptic, type SfxName } from '../../audio/sfx';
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

  const PADS: readonly {
    id: number;
    label: string;
    icon: PixelIconId;
    color: string;
    activeBg: string;
    sfx: SfxName;
  }[] = [
    { id: 0, label: 'Dó', icon: 'heart', color: '#f87171', activeBg: '#ef4444', sfx: 'note0' },
    { id: 1, label: 'Ré', icon: 'drop', color: '#60a5fa', activeBg: '#2563eb', sfx: 'note1' },
    { id: 2, label: 'Mi', icon: 'flower', color: '#4ade80', activeBg: '#16a34a', sfx: 'note2' },
    { id: 3, label: 'Sol', icon: 'star', color: '#facc15', activeBg: '#eab308', sfx: 'note3' }
  ];

  const MAX_ROUNDS = 12;
  const ENERGY_COST = 8;

  let sequence = $state<number[]>([]);
  let playerIndex = $state(0);
  let round = $state(1);
  let activePad = $state<number | null>(null);
  let expectedPad = $state<number | null>(null);
  let phase = $state<'showing' | 'input' | 'mistake' | 'finished'>('showing');
  let statusText = $state('Observe a sequência!');
  let petAnim = $state<AnimationState>('idle');
  let wonAll = $state(false);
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

  function getTempoMs(currentRound: number): { stepMs: number; flashMs: number } {
    if (currentRound <= 3) return { stepMs: 560, flashMs: 340 };
    if (currentRound <= 7) return { stepMs: 470, flashMs: 280 };
    return { stepMs: 390, flashMs: 230 };
  }

  function flashPad(padId: number, durationMs: number) {
    activePad = padId;
    playSfx(PADS[padId].sfx, game.settings.soundEnabled);
    schedule(() => {
      if (activePad === padId) activePad = null;
    }, durationMs);
  }

  function playDemo(seq: number[]) {
    phase = 'showing';
    expectedPad = null;
    playerIndex = 0;
    statusText = `Rodada ${round}: observe ${game.pet?.name ?? 'o amigo'}!`;
    petAnim = 'dance';

    const { stepMs, flashMs } = getTempoMs(round);

    seq.forEach((padId, idx) => {
      const at = 420 + idx * stepMs;
      schedule(() => {
        flashPad(padId, flashMs);
        petAnim = idx % 2 === 0 ? 'dance' : 'play';
      }, at);
    });

    const endAt = 420 + seq.length * stepMs + 160;
    schedule(() => {
      phase = 'input';
      playerIndex = 0;
      petAnim = 'idle';
      statusText = 'Sua vez! Repita as notas.';
    }, endAt);
  }

  function finishGame(didWinAll: boolean) {
    if (phase === 'finished' || destroyed) return;
    phase = 'finished';
    wonAll = didWinAll;
    activePad = null;
    expectedPad = null;
    clearTimers();

    const completed = didWinAll ? MAX_ROUNDS : Math.max(0, round - 1);
    const score = completed * 10;
    const coins = Math.max(5, Math.min(40, 5 + completed * 3));
    const xp = Math.max(8, Math.min(36, 8 + completed * 2));
    petAnim = didWinAll ? 'excited' : completed >= 3 ? 'happy' : 'sad';

    if (!rewardClaimed) {
      rewardClaimed = true;
      const prevBest = game.save.highScores.simon ?? 0;
      isNewRecord = score > prevBest;
      game.applyMinigameReward({
        coins,
        xp,
        happiness: 14,
        energyCost: ENERGY_COST,
        gameId: 'simon',
        score
      });
    }

    statusText = didWinAll
      ? 'Perfeito! Você zerou a melodia!'
      : `Fim! Você completou ${completed} rodada(s)!`;
  }

  function handleTap(padId: number) {
    if (phase !== 'input') return;
    triggerHaptic(12, game.settings.hapticsEnabled);

    const expected = sequence[playerIndex];
    if (expected === padId) {
      flashPad(padId, 220);
      playerIndex += 1;
      petAnim = 'happy';

      if (playerIndex >= sequence.length) {
        if (round >= MAX_ROUNDS) {
          petAnim = 'excited';
          playSfx('win', game.settings.soundEnabled);
          if (game.pet) {
            playPetVoice(game.pet.species, 'happy', game.settings.soundEnabled);
          }
          finishGame(true);
        } else {
          phase = 'showing';
          petAnim = 'excited';
          statusText = 'Boa! Próxima nota...';
          round += 1;
          const nextSeq = [...sequence, Math.floor(Math.random() * 4)];
          sequence = nextSeq;
          schedule(() => playDemo(nextSeq), 680);
        }
      }
    } else {
      phase = 'mistake';
      activePad = expected;
      expectedPad = expected;
      petAnim = 'sad';
      statusText = `Ops! A nota certa era ${PADS[expected].label}!`;
      playSfx('hurt', game.settings.soundEnabled);
      if (game.pet) {
        playPetVoice(game.pet.species, 'sad', game.settings.soundEnabled);
      }
      triggerHaptic([30, 20], game.settings.hapticsEnabled);

      schedule(() => {
        expectedPad = null;
        activePad = null;
        finishGame(false);
      }, 550);
    }
  }

  onMount(() => {
    const startSeq = [Math.floor(Math.random() * 4), Math.floor(Math.random() * 4)];
    sequence = startSeq;
    playDemo(startSeq);
  });

  onDestroy(() => {
    destroyed = true;
    clearTimers();
  });

  let completedRounds = $derived(
    phase === 'finished' ? (wonAll ? MAX_ROUNDS : Math.max(0, round - 1)) : Math.max(0, round - 1)
  );
  let score = $derived(completedRounds * 10);
  let earnedCoins = $derived(Math.max(5, Math.min(40, 5 + completedRounds * 3)));
  let earnedXp = $derived(Math.max(8, Math.min(36, 8 + completedRounds * 2)));
  let canReplay = $derived((game.pet?.stats.energy ?? 0) >= ENERGY_COST);
</script>

{#if game.pet}
  <div class="simon-game">
    <div class="simon-top pixel-box">
      <div class="top-left">
        <button
          type="button"
          class="pixel-btn mini-back-btn"
          onclick={onExit}
          aria-label="Sair do jogo"
        >
          <PixelIcon name="back" size={14} />
        </button>
        <span>Notas do Amigo</span>
      </div>
      <span class="num-font">R{round}/{MAX_ROUNDS}</span>
    </div>

    <div class="simon-stage pixel-box-soft">
      <PetSprite
        species={game.pet.species}
        paletteId={game.pet.paletteId}
        equipped={game.pet.equipped}
        animation={petAnim}
        size={72}
      />
      <p class="simon-msg">{statusText}</p>
      <div class="note-pips" aria-label={`Progresso: ${playerIndex} de ${sequence.length} notas`}>
        {#each sequence as _, idx (idx)}
          <span class={`note-pip ${idx < playerIndex ? 'is-done' : ''}`}></span>
        {/each}
      </div>
    </div>

    <div class="pads-grid">
      {#each PADS as pad (pad.id)}
        {@const isLit = activePad === pad.id}
        {@const isExpected = expectedPad === pad.id}
        <button
          type="button"
          class={`pad-btn pixel-btn ${isLit ? 'is-lit' : ''} ${isExpected ? 'is-expected' : ''}`}
          style={`background: ${isLit ? pad.activeBg : pad.color};`}
          aria-disabled={phase !== 'input'}
          onclick={() => handleTap(pad.id)}
        >
          <PixelIcon name={pad.icon} size={24} />
          <span>{pad.label}</span>
        </button>
      {/each}
    </div>

    {#if phase === 'finished'}
      <div class="done-box pixel-box">
        {#if isNewRecord && score > 0}
          <span class="record-badge num-font">★ NOVO RECORDE!</span>
        {/if}
        <strong>{score} pontos ({completedRounds} rodadas)!</strong>
        <span>+{earnedCoins} moedas · +{earnedXp} XP · +14 alegria</span>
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
  .simon-game {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .simon-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 6px 10px;
    font-weight: 700;
    font-size: 0.88rem;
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

  .simon-stage {
    padding: 8px 10px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 5px;
  }

  .simon-msg {
    margin: 0;
    font-weight: 700;
    font-size: 0.88rem;
    text-align: center;
  }

  .note-pips {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 5px;
    min-height: 10px;
  }

  .note-pip {
    width: 9px;
    height: 9px;
    border: 2px solid var(--border);
    background: #ffffff;
  }

  .note-pip.is-done {
    background: #231934;
  }

  .pads-grid {
    flex: 1;
    min-height: 0;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 9px;
  }

  .pad-btn {
    flex-direction: column;
    min-height: 76px;
    font-size: 0.96rem;
    gap: 4px;
  }

  .pad-btn[aria-disabled='true'] {
    cursor: default;
  }

  .pad-btn[aria-disabled='true']:active {
    transform: none;
    box-shadow: 0 3px 0 var(--border);
  }

  .pad-btn.is-lit {
    transform: scale(0.96);
    filter: brightness(1.18);
    box-shadow: 0 0 0 3px #ffffff, 0 3px 0 var(--border);
  }

  .pad-btn.is-expected {
    animation: pad-pulse 180ms steps(2) infinite;
  }

  @keyframes pad-pulse {
    0%,
    100% {
      box-shadow: 0 0 0 3px #ffffff, 0 3px 0 var(--border);
    }
    50% {
      box-shadow: 0 0 0 3px #231934, 0 3px 0 var(--border);
    }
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
