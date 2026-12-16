<script lang="ts">
  import { onDestroy } from 'svelte';
  import { playPetVoice, playSfx, triggerHaptic } from '../../audio/sfx';
  import type { PixelIconId } from '../../pixel/icons';
  import type { AnimationState, SpeciesId } from '../../pixel/types';
  import { game } from '../../state/game.svelte';
  import PetSprite from '../PetSprite.svelte';
  import PixelIcon from '../PixelIcon.svelte';

  interface Props {
    onExit: () => void;
    onReplay: () => void;
  }

  type Move = 'rock' | 'paper' | 'scissors';

  let { onExit, onReplay }: Props = $props();

  const ENERGY_COST = 8;

  const MOVES: readonly { id: Move; label: string; icon: PixelIconId }[] = [
    { id: 'rock', label: 'Pedra', icon: 'rock' },
    { id: 'paper', label: 'Papel', icon: 'paper' },
    { id: 'scissors', label: 'Tesoura', icon: 'scissors' }
  ];

  const RPS_QUIPS: Record<
    SpeciesId,
    { petWin: string[]; playerWin: string[]; tie: string[] }
  > = {
    dog: {
      petWin: ['Au au! Peguei você!', 'Ganhei! Balançando o rabinho!'],
      playerWin: ['Awn, você é muito bom, au!', 'Fui driblado! Au!'],
      tie: ['Au! Pensamos igualzinho!', 'Empatou! Mais uma, au!']
    },
    cat: {
      petWin: ['Miau~ Previsível, humano!', 'Vitória felina com elegância!'],
      playerWin: ['Hmph... sorte de principiante, miau!', 'Eita! Você leu minha mente~'],
      tie: ['Miau?! Igualzinho ao meu!', 'Empate zen, ronron~']
    },
    fox: {
      petWin: ['Yip! Rápido demais pra você!', 'Haha! Caiu na minha armadilha!'],
      playerWin: ['Yip! Você foi mais esperto!', 'Opa! Me pegou no zigue-zague!'],
      tie: ['Yip! Mesma jogada secreta!', 'Empatou! Vamos desempatar!']
    },
    frog: {
      petWin: ['Ribbit! Sabedoria do lago!', 'Croac! Vitória zen!'],
      playerWin: ['Ribbit... pulei pro lado errado!', 'Fiquei coradinho, croac!'],
      tie: ['Croac~ Sintonia perfeita!', 'Empate tranquilo no lago!']
    },
    bee: {
      petWin: ['Bzz! Rápido como um zumbido!', 'Vitória docinha pra mim!'],
      playerWin: ['Bzz... minhas antenas falharam!', 'Eita! Venceu o modo turbo!'],
      tie: ['Bzz-bzz! Mesmo ritmo no ar!', 'Empatou! Zumbindo igual!']
    }
  };

  let playerWins = $state(0);
  let petWins = $state(0);
  let round = $state(1);
  let lastResult = $state('Escolha sua jogada (melhor de 3)!');
  let petQuip = $state('');
  let playerChoice = $state<Move | null>(null);
  let petChoice = $state<Move | null>(null);
  let isRevealing = $state(false);
  let revealBeat = $state(0);
  let matchDone = $state(false);
  let petAnim = $state<AnimationState>('idle');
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

  function pickQuip(species: SpeciesId, outcome: 'petWin' | 'playerWin' | 'tie'): string {
    const list = RPS_QUIPS[species][outcome];
    return list[Math.floor(Math.random() * list.length)];
  }

  function beats(a: Move, b: Move): boolean {
    return (
      (a === 'rock' && b === 'scissors') ||
      (a === 'paper' && b === 'rock') ||
      (a === 'scissors' && b === 'paper')
    );
  }

  function resolveRound(move: Move) {
    if (!game.pet) return;
    const all: Move[] = ['rock', 'paper', 'scissors'];
    const cpu = all[Math.floor(Math.random() * 3)];
    petChoice = cpu;
    isRevealing = false;

    const species = game.pet.species;

    if (move === cpu) {
      lastResult = 'Empate! Jogue novamente.';
      petAnim = 'play';
      petQuip = pickQuip(species, 'tie');
      playSfx('click', game.settings.soundEnabled);
      playPetVoice(species, 'play', game.settings.soundEnabled);
      return;
    }

    if (beats(move, cpu)) {
      playerWins += 1;
      lastResult = 'Você venceu a rodada!';
      petAnim = 'shy';
      petQuip = pickQuip(species, 'playerWin');
      playSfx('coin', game.settings.soundEnabled);
      schedule(() => playPetVoice(species, 'sad', game.settings.soundEnabled), 100);
      triggerHaptic(18, game.settings.hapticsEnabled);
    } else {
      petWins += 1;
      lastResult = `${game.pet.name} venceu a rodada!`;
      petAnim = 'excited';
      petQuip = pickQuip(species, 'petWin');
      playSfx('lose', game.settings.soundEnabled);
      schedule(() => playPetVoice(species, 'happy', game.settings.soundEnabled), 110);
      triggerHaptic(12, game.settings.hapticsEnabled);
    }

    if (playerWins >= 2 || petWins >= 2) {
      matchDone = true;
      const won = playerWins > petWins;
      const coins = won ? 14 : 6;
      const xp = won ? 16 : 9;
      const score = playerWins * 10 + (won ? 10 : 0);
      petAnim = won ? 'happy' : 'excited';

      if (!rewardClaimed) {
        rewardClaimed = true;
        const prevBest = game.save.highScores.rps ?? 0;
        isNewRecord = score > prevBest;
        game.applyMinigameReward({
          coins,
          xp,
          happiness: 12,
          energyCost: ENERGY_COST,
          gameId: 'rps',
          score
        });
      }

      lastResult = won
        ? `Vitória! +${coins} moedas!`
        : `Bom jogo! +${coins} moedas de participação!`;
    } else {
      round += 1;
    }
  }

  function playRound(move: Move) {
    if (matchDone || isRevealing) return;
    isRevealing = true;
    playerChoice = move;
    petChoice = null;
    petQuip = '';
    petAnim = 'play';
    revealBeat = 1;
    lastResult = 'Jo...';
    playSfx('click', game.settings.soundEnabled);

    schedule(() => {
      revealBeat = 2;
      lastResult = 'Jo-Ken...';
      playSfx('click', game.settings.soundEnabled);
    }, 150);

    schedule(() => {
      revealBeat = 3;
      lastResult = 'Jo-Ken-Pô!';
      playSfx('click', game.settings.soundEnabled);
    }, 300);

    schedule(() => {
      revealBeat = 0;
      resolveRound(move);
    }, 450);
  }

  onDestroy(() => {
    destroyed = true;
    clearTimers();
  });

  let wonMatch = $derived(playerWins > petWins);
  let score = $derived(playerWins * 10 + (wonMatch ? 10 : 0));
  let earnedCoins = $derived(wonMatch ? 14 : 6);
  let earnedXp = $derived(wonMatch ? 16 : 9);
  let canReplay = $derived((game.pet?.stats.energy ?? 0) >= ENERGY_COST);
</script>

{#if game.pet}
  <div class="rps-game">
    <div class="scoreboard pixel-box">
      <button
        type="button"
        class="pixel-btn mini-back-btn"
        onclick={onExit}
        aria-label="Sair do jogo"
      >
        <PixelIcon name="back" size={14} />
      </button>

      <div class="score-side">
        <span>Você</span>
        <div class="pips" aria-label={`Você: ${playerWins} de 2 vitórias`}>
          {#each [0, 1] as i (i)}
            <span class={`pip ${playerWins > i ? 'is-won-player' : ''}`}></span>
          {/each}
        </div>
      </div>

      <span class="round-tag num-font">R{round}</span>

      <div class="score-side">
        <div class="pips" aria-label={`${game.pet.name}: ${petWins} de 2 vitórias`}>
          {#each [0, 1] as i (i)}
            <span class={`pip ${petWins > i ? 'is-won-pet' : ''}`}></span>
          {/each}
        </div>
        <span>{game.pet.name}</span>
      </div>
    </div>

    <div class="duel-stage pixel-box-soft">
      <div class={`pet-box ${isRevealing ? 'is-shaking' : ''}`} data-beat={revealBeat}>
        <PetSprite
          species={game.pet.species}
          paletteId={game.pet.paletteId}
          equipped={game.pet.equipped}
          animation={petAnim}
          size={84}
        />
      </div>

      {#if petQuip}
        <div class="quip-bubble pixel-box">{petQuip}</div>
      {/if}

      <div class="picks-row">
        <div class={`pick-slot pixel-box ${isRevealing ? 'is-shaking' : ''}`}>
          <span>Você</span>
          {#if playerChoice}
            <PixelIcon name={playerChoice} size={28} />
          {:else}
            <span class="q-mark num-font">?</span>
          {/if}
        </div>
        <span class="vs num-font">VS</span>
        <div class={`pick-slot pixel-box ${isRevealing ? 'is-shaking' : ''}`}>
          <span>{game.pet.name}</span>
          {#if petChoice}
            <PixelIcon name={petChoice} size={28} />
          {:else}
            <span class="q-mark num-font">?</span>
          {/if}
        </div>
      </div>

      <p class="round-msg">{lastResult}</p>
    </div>

    {#if matchDone}
      <div class="done-box pixel-box">
        {#if isNewRecord && score > 0}
          <span class="record-badge num-font">★ NOVO RECORDE!</span>
        {/if}
        <strong>{wonMatch ? 'Você venceu o duelo!' : `${game.pet.name} venceu desta vez!`}</strong>
        <span>+{earnedCoins} moedas · +{earnedXp} XP · +12 alegria</span>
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
    {:else}
      <div class="moves-grid">
        {#each MOVES as mv (mv.id)}
          <button
            type="button"
            class="pixel-btn move-btn"
            disabled={isRevealing}
            onclick={() => playRound(mv.id)}
          >
            <PixelIcon name={mv.icon} size={26} />
            <span>{mv.label}</span>
          </button>
        {/each}
      </div>
    {/if}
  </div>
{/if}

<style>
  .rps-game {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .scoreboard {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 6px 10px;
    font-size: 0.84rem;
    font-weight: 700;
    gap: 6px;
  }

  .mini-back-btn {
    padding: 4px 7px;
    min-height: 28px;
    flex-shrink: 0;
  }

  .score-side {
    display: flex;
    align-items: center;
    gap: 5px;
  }

  .pips {
    display: inline-flex;
    gap: 4px;
  }

  .pip {
    width: 10px;
    height: 10px;
    border: 2px solid var(--border);
    background: #ffffff;
  }

  .pip.is-won-player {
    background: var(--accent-mint);
  }

  .pip.is-won-pet {
    background: var(--accent-pink);
  }

  .round-tag {
    padding: 2px 6px;
    background: var(--bg-soft);
    border: 2px solid var(--border);
    font-size: 0.74rem;
  }

  .duel-stage {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 9px;
    padding: 10px;
  }

  .pet-box.is-shaking,
  .pick-slot.is-shaking {
    animation: jokenpo-shake 150ms steps(2) infinite;
  }

  @keyframes jokenpo-shake {
    0%,
    100% {
      transform: translateY(0);
    }
    50% {
      transform: translateY(-5px);
    }
  }

  .quip-bubble {
    padding: 4px 10px;
    font-size: 0.78rem;
    font-weight: 700;
    text-align: center;
    background: #fffbeb;
  }

  .picks-row {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .pick-slot {
    width: 84px;
    height: 72px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4px;
    font-size: 0.76rem;
    font-weight: 700;
  }

  .q-mark {
    font-size: 1.3rem;
    color: var(--ink-muted);
  }

  .vs {
    font-size: 0.95rem;
    color: #b91c1c;
  }

  .round-msg {
    margin: 0;
    font-weight: 700;
    text-align: center;
    font-size: 0.9rem;
  }

  .moves-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;
  }

  .move-btn {
    flex-direction: column;
    padding: 9px 6px;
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
