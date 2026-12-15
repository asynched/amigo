<script lang="ts">
  import { game } from '../state/game.svelte';
  import PixelIcon from './PixelIcon.svelte';
  import CatchGame from './games/CatchGame.svelte';
  import RpsGame from './games/RpsGame.svelte';
  import MemoryGame from './games/MemoryGame.svelte';

  type ActiveGame = 'none' | 'catch' | 'rps' | 'memory';

  let activeGame = $state<ActiveGame>('none');

  function launchGame(id: ActiveGame) {
    if (!game.pet) return;
    if (game.pet.isSleeping) {
      game.pushToast('Acorde seu amigo antes de jogar!', 'warn');
      return;
    }
    if (game.pet.stats.energy < 10) {
      game.pushToast('Energia baixa! Coloque seu amigo para dormir.', 'warn');
      return;
    }
    activeGame = id;
  }
</script>

{#if game.pet}
  <section class="games-hub">
    {#if activeGame === 'none'}
      <div class="energy-banner pixel-box-soft">
        <div class="energy-label">
          <PixelIcon name="bolt" size={18} />
          <span>Energia disponível: <strong class="num-font">{Math.round(game.pet.stats.energy)}%</strong></span>
        </div>
        <span class="energy-hint">Jogue para ganhar moedas e XP!</span>
      </div>

      <div class="cartridges">
        <button type="button" class="cartridge pixel-btn pixel-btn-primary" onclick={() => launchGame('catch')}>
          <div class="cart-icon">
            <PixelIcon name="apple" size={32} />
          </div>
          <div class="cart-text">
            <strong>Pega-Petisco</strong>
            <span>Desvie das botas e pegue comidinhas!</span>
          </div>
          <span class="cart-cost num-font">-12⚡</span>
        </button>

        <button type="button" class="cartridge pixel-btn pixel-btn-sky" onclick={() => launchGame('rps')}>
          <div class="cart-icon">
            <PixelIcon name="scissors" size={32} />
          </div>
          <div class="cart-text">
            <strong>Pedra, Papel e Tesoura</strong>
            <span>Duelo melhor de 3 contra {game.pet.name}!</span>
          </div>
          <span class="cart-cost num-font">-8⚡</span>
        </button>

        <button type="button" class="cartridge pixel-btn pixel-btn-purple" onclick={() => launchGame('memory')}>
          <div class="cart-icon">
            <PixelIcon name="star" size={32} />
          </div>
          <div class="cart-text">
            <strong>Memória Pixel</strong>
            <span>Combine os 6 pares no menor número de jogadas!</span>
          </div>
          <span class="cart-cost num-font">-10⚡</span>
        </button>
      </div>
    {:else}
      <div class="active-header">
        <button type="button" class="pixel-btn back-btn" onclick={() => (activeGame = 'none')}>
          ◀ Sair do jogo
        </button>
      </div>

      {#if activeGame === 'catch'}
        <CatchGame onExit={() => (activeGame = 'none')} />
      {:else if activeGame === 'rps'}
        <RpsGame onExit={() => (activeGame = 'none')} />
      {:else}
        <MemoryGame onExit={() => (activeGame = 'none')} />
      {/if}
    {/if}
  </section>
{/if}

<style>
  .games-hub {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 10px 12px;
    overflow-y: auto;
  }

  .energy-banner {
    padding: 10px 12px;
    display: flex;
    flex-direction: column;
    gap: 3px;
  }

  .energy-label {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 0.96rem;
  }

  .energy-hint {
    font-size: 0.8rem;
    color: var(--ink-muted);
  }

  .cartridges {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .cartridge {
    justify-content: flex-start;
    padding: 12px;
    gap: 10px;
    text-align: left;
  }

  .cart-icon {
    width: 44px;
    height: 44px;
    background: #ffffff;
    border: 2px solid var(--border);
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  .cart-text {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .cart-text strong {
    font-size: 1rem;
  }

  .cart-text span {
    font-size: 0.8rem;
    font-weight: 400;
    color: var(--ink-muted);
  }

  .cart-cost {
    font-size: 0.72rem;
    padding: 3px 6px;
    background: #231934;
    color: #fde047;
    flex-shrink: 0;
  }

  .active-header {
    display: flex;
    align-items: center;
  }

  .back-btn {
    padding: 5px 10px;
    font-size: 0.82rem;
  }
</style>
