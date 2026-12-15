<script lang="ts">
  import { playSfx, triggerHaptic } from '../../audio/sfx';
  import type { PixelIconId } from '../../pixel/icons';
  import { game } from '../../state/game.svelte';
  import PetSprite from '../PetSprite.svelte';
  import PixelIcon from '../PixelIcon.svelte';

  interface Props {
    onExit: () => void;
  }

  type Move = 'rock' | 'paper' | 'scissors';

  let { onExit }: Props = $props();

  const MOVES: { id: Move; label: string; icon: PixelIconId }[] = [
    { id: 'rock', label: 'Pedra', icon: 'rock' },
    { id: 'paper', label: 'Papel', icon: 'paper' },
    { id: 'scissors', label: 'Tesoura', icon: 'scissors' }
  ];

  let playerWins = $state(0);
  let petWins = $state(0);
  let round = $state(1);
  let lastResult = $state('Escolha sua jogada (melhor de 3)!');
  let playerChoice = $state<Move | null>(null);
  let petChoice = $state<Move | null>(null);
  let matchDone = $state(false);

  function beats(a: Move, b: Move): boolean {
    return (
      (a === 'rock' && b === 'scissors') ||
      (a === 'paper' && b === 'rock') ||
      (a === 'scissors' && b === 'paper')
    );
  }

  function playRound(move: Move) {
    if (matchDone) return;
    const all: Move[] = ['rock', 'paper', 'scissors'];
    const cpu = all[Math.floor(Math.random() * 3)];
    playerChoice = move;
    petChoice = cpu;

    if (move === cpu) {
      lastResult = 'Empate! Jogue novamente.';
      playSfx('click', game.settings.soundEnabled);
      return;
    }

    if (beats(move, cpu)) {
      playerWins += 1;
      lastResult = 'Você venceu a rodada!';
      playSfx('coin', game.settings.soundEnabled);
      triggerHaptic(18, game.settings.hapticsEnabled);
    } else {
      petWins += 1;
      lastResult = `${game.pet?.name ?? 'Amigo'} venceu a rodada!`;
      playSfx('lose', game.settings.soundEnabled);
      triggerHaptic(12, game.settings.hapticsEnabled);
    }

    if (playerWins >= 2 || petWins >= 2) {
      matchDone = true;
      const won = playerWins > petWins;
      const coins = won ? 18 : 8;
      const xp = won ? 18 : 10;
      game.applyMinigameReward({ coins, xp, happiness: 12, energyCost: 8 });
      lastResult = won
        ? `Vitória! +${coins} moedas!`
        : `Bom jogo! +${coins} moedas de participação!`;
    } else {
      round += 1;
    }
  }
</script>

{#if game.pet}
  <div class="rps-game">
    <div class="scoreboard pixel-box">
      <span>Você: <strong class="num-font">{playerWins}</strong></span>
      <span class="num-font">R{round}</span>
      <span>{game.pet.name}: <strong class="num-font">{petWins}</strong></span>
    </div>

    <div class="duel-stage pixel-box-soft">
      <div class="pet-box">
        <PetSprite
          species={game.pet.species}
          paletteId={game.pet.paletteId}
          equipped={game.pet.equipped}
          expression={matchDone && petWins > playerWins ? 'happy' : 'idle1'}
          size={92}
        />
      </div>

      <div class="picks-row">
        <div class="pick-slot pixel-box">
          <span>Você</span>
          {#if playerChoice}
            <PixelIcon name={playerChoice} size={28} />
          {:else}
            <span class="q-mark num-font">?</span>
          {/if}
        </div>
        <span class="vs num-font">VS</span>
        <div class="pick-slot pixel-box">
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
      <button type="button" class="pixel-btn pixel-btn-primary done-btn" onclick={onExit}>
        Voltar aos jogos
      </button>
    {:else}
      <div class="moves-grid">
        {#each MOVES as mv (mv.id)}
          <button type="button" class="pixel-btn move-btn" onclick={() => playRound(mv.id)}>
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
    gap: 10px;
  }

  .scoreboard {
    display: flex;
    justify-content: space-between;
    padding: 9px 12px;
    font-size: 0.92rem;
  }

  .duel-stage {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 12px;
    padding: 12px;
  }

  .picks-row {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .pick-slot {
    width: 84px;
    height: 76px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4px;
    font-size: 0.78rem;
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
  }

  .moves-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;
  }

  .move-btn {
    flex-direction: column;
    padding: 10px 6px;
  }

  .done-btn {
    padding: 12px;
    font-size: 1rem;
  }
</style>
