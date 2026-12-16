<script lang="ts">
  import { onDestroy } from 'svelte';
  import { playSfx } from '../audio/sfx';
  import type { PixelIconId } from '../pixel/icons';
  import type { MinigameId } from '../pixel/types';
  import { game } from '../state/game.svelte';
  import { MINIGAME_UNLOCK_LEVELS } from '../state/simulation';
  import PixelIcon from './PixelIcon.svelte';
  import CatchGame from './games/CatchGame.svelte';
  import CupsGame from './games/CupsGame.svelte';
  import MemoryGame from './games/MemoryGame.svelte';
  import RpsGame from './games/RpsGame.svelte';
  import RunnerGame from './games/RunnerGame.svelte';
  import SimonGame from './games/SimonGame.svelte';
  import SnakeGame from './games/SnakeGame.svelte';
  import WhackGame from './games/WhackGame.svelte';

  interface CartridgeDef {
    id: MinigameId;
    title: string;
    subtitle: string;
    icon: PixelIconId;
    energyCost: number;
    btnClass: string;
  }

  const CARTRIDGES: CartridgeDef[] = [
    {
      id: 'catch',
      title: 'Pega-Petisco',
      subtitle: 'Desvie das botas e pegue comidinhas!',
      icon: 'apple',
      energyCost: 12,
      btnClass: 'pixel-btn-primary'
    },
    {
      id: 'rps',
      title: 'Pedra, Papel e Tesoura',
      subtitle: 'Duelo melhor de 3 contra seu amigo!',
      icon: 'scissors',
      energyCost: 8,
      btnClass: 'pixel-btn-sky'
    },
    {
      id: 'memory',
      title: 'Memória Pixel',
      subtitle: 'Combine os 6 pares no menor número de jogadas!',
      icon: 'cards',
      energyCost: 10,
      btnClass: 'pixel-btn-purple'
    },
    {
      id: 'runner',
      title: 'Corrida do Amigo',
      subtitle: 'Pule obstáculos e pegue estrelas no ar!',
      icon: 'flag',
      energyCost: 10,
      btnClass: 'pixel-btn-mint'
    },
    {
      id: 'whack',
      title: 'Pega-Estrela',
      subtitle: 'Toque rápido nos prêmios e evite bombas!',
      icon: 'star',
      energyCost: 10,
      btnClass: 'pixel-btn-pink'
    },
    {
      id: 'simon',
      title: 'Notas do Amigo',
      subtitle: 'Memorize e repita a melodia 8-bit!',
      icon: 'note',
      energyCost: 8,
      btnClass: 'pixel-btn-sky'
    },
    {
      id: 'cups',
      title: 'Jogo dos Copos',
      subtitle: 'Acompanhe o bolinho escondido!',
      icon: 'shellCup',
      energyCost: 8,
      btnClass: 'pixel-btn-primary'
    },
    {
      id: 'snake',
      title: 'Cobrinha Retrô',
      subtitle: 'Clássico portátil de 1989 no controle!',
      icon: 'snake',
      energyCost: 12,
      btnClass: 'pixel-btn-mint'
    }
  ];

  let runNonce = $state(0);

  function launchGame(item: CartridgeDef) {
    if (!game.pet) return;
    const unlockLevel = MINIGAME_UNLOCK_LEVELS[item.id];
    if (game.pet.level < unlockLevel) {
      game.pushToast(`Desbloqueia no nível ${unlockLevel}!`, 'warn');
      playSfx('locked', game.settings.soundEnabled);
      return;
    }
    if (game.pet.isSleeping) {
      game.pushToast('Acorde seu amigo antes de jogar!', 'warn');
      playSfx('locked', game.settings.soundEnabled);
      return;
    }
    if (game.pet.stats.energy < item.energyCost) {
      game.pushToast('Energia baixa! Coloque seu amigo para dormir.', 'warn');
      playSfx('locked', game.settings.soundEnabled);
      return;
    }
    playSfx('click', game.settings.soundEnabled);
    runNonce += 1;
    game.activeMinigame = item.id;
  }

  function exitGame() {
    game.activeMinigame = null;
  }

  function replayActiveGame() {
    if (!game.pet || !game.activeMinigame) return;
    const item = CARTRIDGES.find((c) => c.id === game.activeMinigame);
    if (!item) return;
    if (game.pet.stats.energy < item.energyCost) {
      game.pushToast('Energia baixa para jogar de novo!', 'warn');
      playSfx('locked', game.settings.soundEnabled);
      return;
    }
    playSfx('click', game.settings.soundEnabled);
    runNonce += 1;
  }

  onDestroy(() => {
    game.activeMinigame = null;
  });
</script>

{#if game.pet}
  <section class="games-hub">
    {#if game.activeMinigame === null}
      <div class="energy-banner pixel-box-soft">
        <div class="energy-label">
          <PixelIcon name="bolt" size={18} />
          <span>Energia disponível: <strong class="num-font">{Math.round(game.pet.stats.energy)}%</strong></span>
        </div>
        <span class="energy-hint">Suba de nível para liberar todos os 8 cartuchos!</span>
      </div>

      <div class="scroll-area cartridges">
        {#each CARTRIDGES as item (item.id)}
          {@const unlockLevel = MINIGAME_UNLOCK_LEVELS[item.id]}
          {@const locked = game.pet.level < unlockLevel}
          {@const best = game.save.highScores[item.id] ?? 0}
          <button
            type="button"
            class={`cartridge pixel-btn ${locked ? 'is-locked' : item.btnClass}`}
            onclick={() => launchGame(item)}
          >
            <div class="cart-icon">
              <PixelIcon name={locked ? 'lock' : item.icon} size={30} />
            </div>
            <div class="cart-text">
              <strong>{item.title}</strong>
              <span>{locked ? `Desbloqueia no Nível ${unlockLevel}` : item.subtitle}</span>
              {#if !locked && best > 0}
                <span class="record-chip">
                  <PixelIcon name="trophy" size={12} />
                  <span class="num-font">Recorde: {best}</span>
                </span>
              {/if}
            </div>
            {#if locked}
              <span class="cart-cost num-font">Nv.{unlockLevel}</span>
            {:else}
              <span class="cart-cost num-font">
                <span>-{item.energyCost}</span>
                <PixelIcon name="bolt" size={11} />
              </span>
            {/if}
          </button>
        {/each}
      </div>
    {:else}
      {#key `${game.activeMinigame}-${runNonce}`}
        {#if game.activeMinigame === 'catch'}
          <CatchGame onExit={exitGame} onReplay={replayActiveGame} />
        {:else if game.activeMinigame === 'rps'}
          <RpsGame onExit={exitGame} onReplay={replayActiveGame} />
        {:else if game.activeMinigame === 'memory'}
          <MemoryGame onExit={exitGame} onReplay={replayActiveGame} />
        {:else if game.activeMinigame === 'runner'}
          <RunnerGame onExit={exitGame} onReplay={replayActiveGame} />
        {:else if game.activeMinigame === 'whack'}
          <WhackGame onExit={exitGame} onReplay={replayActiveGame} />
        {:else if game.activeMinigame === 'simon'}
          <SimonGame onExit={exitGame} onReplay={replayActiveGame} />
        {:else if game.activeMinigame === 'cups'}
          <CupsGame onExit={exitGame} onReplay={replayActiveGame} />
        {:else}
          <SnakeGame onExit={exitGame} onReplay={replayActiveGame} />
        {/if}
      {/key}
    {/if}
  </section>
{/if}

<style>
  .games-hub {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 10px 12px;
    overflow: hidden;
  }

  .energy-banner {
    padding: 9px 12px;
    display: flex;
    flex-direction: column;
    gap: 3px;
    flex-shrink: 0;
  }

  .energy-label {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 0.94rem;
  }

  .energy-hint {
    font-size: 0.78rem;
    color: var(--ink-muted);
  }

  .cartridges {
    display: flex;
    flex-direction: column;
    gap: 9px;
    padding-bottom: 8px;
  }

  .cartridge {
    justify-content: flex-start;
    padding: 10px 11px;
    gap: 10px;
    text-align: left;
  }

  .cartridge.is-locked {
    background: #e5ddc8;
    opacity: 0.78;
  }

  .cart-icon {
    width: 42px;
    height: 42px;
    background: #ffffff;
    border: 2px solid var(--border);
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  .cart-text {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .cart-text strong {
    font-size: 0.96rem;
  }

  .cart-text span {
    font-size: 0.78rem;
    font-weight: 400;
    color: var(--ink-muted);
  }

  .record-chip {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    align-self: flex-start;
    margin-top: 2px;
    padding: 1px 6px;
    background: rgba(255, 255, 255, 0.85);
    border: 2px solid var(--border);
    font-size: 0.68rem !important;
    font-weight: 700 !important;
    color: var(--ink) !important;
  }

  .cart-cost {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    font-size: 0.7rem;
    padding: 3px 6px;
    background: #231934;
    color: #fde047;
    flex-shrink: 0;
  }
</style>
