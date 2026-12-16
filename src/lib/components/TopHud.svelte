<script lang="ts">
  import { game } from '../state/game.svelte';
  import PixelIcon from './PixelIcon.svelte';

  let xpPct = $derived(
    game.pet ? Math.min(100, Math.round((game.pet.xp / game.xpNeeded) * 100)) : 0
  );
</script>

{#if game.pet}
  <header class="top-hud">
    <div class="hud-left">
      <div class="name-line">
        <span class="pet-name">{game.pet.name}</span>
        <span class="level-badge num-font">NV {game.pet.level}</span>
      </div>
      <div class="xp-track" title={`XP: ${game.pet.xp}/${game.xpNeeded}`}>
        <div class="xp-fill" style={`width: ${xpPct}%`}></div>
      </div>
    </div>

    <div class="hud-right">
      <div class="coin-pill pixel-box" aria-label="Moedas">
        <PixelIcon name="coin" size={16} />
        <span class="num-font">{game.pet.coins}</span>
      </div>

      <button
        type="button"
        class="icon-btn pixel-btn"
        onclick={() => game.toggleSound()}
        aria-label={game.settings.soundEnabled ? 'Desativar som' : 'Ativar som'}
        title={game.settings.soundEnabled ? 'Som ligado' : 'Som mudo'}
      >
        <PixelIcon name={game.settings.soundEnabled ? 'soundOn' : 'soundOff'} size={18} />
      </button>

      <button
        type="button"
        class="icon-btn pixel-btn"
        onclick={() => {
          game.settingsOpen = true;
        }}
        aria-label="Configurações"
        title="Configurações"
      >
        <PixelIcon name="gear" size={18} />
      </button>
    </div>
  </header>
{/if}

<style>
  .top-hud {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 10px 12px;
    background: #231934;
    color: #fff7e6;
    border-bottom: 3px solid #140d21;
    flex-shrink: 0;
  }

  .hud-left {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .name-line {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .pet-name {
    font-weight: 700;
    font-size: 1.05rem;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .level-badge {
    background: #fde047;
    color: #231934;
    font-size: 0.68rem;
    font-weight: 700;
    padding: 1px 5px;
    flex-shrink: 0;
  }

  .xp-track {
    width: 100%;
    max-width: 150px;
    height: 7px;
    background: #3d2c59;
    border: 2px solid #0e0917;
    overflow: hidden;
  }

  .xp-fill {
    height: 100%;
    background: #4ade80;
    transition: width 220ms steps(6);
  }

  .hud-right {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
  }

  .coin-pill {
    display: flex;
    align-items: center;
    gap: 5px;
    padding: 4px 8px;
    background: #3b2a56;
    color: #fde047;
    border-color: #0e0917;
    box-shadow: 2px 2px 0 #0e0917;
    font-size: 0.85rem;
  }

  .icon-btn {
    min-width: 38px;
    min-height: 38px;
    padding: 6px;
    background: #fff7e6;
    border-width: 2px;
    box-shadow: 0 2px 0 #0e0917;
  }

  .icon-btn:active:not(:disabled) {
    transform: translateY(2px);
    box-shadow: 0 0 0 #0e0917;
  }
</style>
