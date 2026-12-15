<script lang="ts">
  import { FOODS } from '../data/catalog';
  import type { PetExpression } from '../pixel/types';
  import { game } from '../state/game.svelte';
  import type { PetMood } from '../state/simulation';
  import PetSprite from './PetSprite.svelte';
  import PixelIcon from './PixelIcon.svelte';
  import SceneBackdrop from './SceneBackdrop.svelte';

  let foodDrawerOpen = $state(false);

  const MOOD_LABELS: Record<PetMood, string> = {
    sleeping: 'Dormindo... Zzz',
    sad: 'Tristonho (precisa de carinho)',
    hungry: 'Com fominha!',
    dirty: 'Precisando de banho',
    tired: 'Com soninho',
    happy: 'Felizinho',
    ecstatic: 'Radiante!'
  };

  let petExpression = $derived.by<PetExpression | undefined>(() => {
    if (!game.pet) return undefined;
    if (game.transientExpression) return game.transientExpression;
    if (game.pet.isSleeping) return 'sleep';
    if (game.mood === 'sad' || game.mood === 'hungry') return 'sad';
    return undefined;
  });

  function statColor(val: number): string {
    if (val >= 60) return '#4ade80';
    if (val >= 30) return '#fbbf24';
    return '#ef4444';
  }

  function handleFeed(foodId: string) {
    const fed = game.feed(foodId);
    if (fed) {
      foodDrawerOpen = false;
    }
  }
</script>

{#if game.pet}
  <section class="care-stage">
    <!-- Portable screen bezel with live pixel backdrop -->
    <div class="screen-bezel pixel-box">
      <div class="stage-canvas">
        <SceneBackdrop sceneId={game.pet.sceneId} isSleeping={game.pet.isSleeping} />

        <!-- Mood status chip -->
        <div class="mood-chip">
          <span>{MOOD_LABELS[game.mood]}</span>
        </div>

        <!-- Speech bubble -->
        {#if game.speechBubble}
          <div class="speech-bubble" role="status">
            {game.speechBubble}
          </div>
        {/if}

        <!-- Interactive Pet -->
        <button
          type="button"
          class={`pet-hitarea ${game.pet.isSleeping ? 'is-sleeping' : ''}`}
          onclick={() => game.petCompanion()}
          aria-label={`Fazer carinho em ${game.pet.name}`}
        >
          <PetSprite
            species={game.pet.species}
            paletteId={game.pet.paletteId}
            equipped={game.pet.equipped}
            expression={petExpression}
            animateIdle={!game.pet.isSleeping && !game.transientExpression}
            size={132}
          />
        </button>

        <!-- Poops on the floor -->
        {#if game.pet.poopCount > 0}
          <div class="poop-row">
            {#each Array(game.pet.poopCount) as _, idx (idx)}
              <button
                type="button"
                class="poop-btn"
                onclick={() => game.cleanPoop()}
                title="Limpar sujeirinha (+3 moedas)"
                aria-label="Limpar sujeirinha"
              >
                <PixelIcon name="poop" size={26} />
              </button>
            {/each}
          </div>
        {/if}

        <!-- Floating particles -->
        {#each game.particles as p (p.id)}
          <div class="particle" style={`left: ${p.x}%; top: ${p.y}%;`}>
            {#if p.type === 'heart'}
              <PixelIcon name="heart" size={18} />
            {:else if p.type === 'bubble'}
              <PixelIcon name="bubble" size={18} />
            {:else if p.type === 'food'}
              <PixelIcon name="apple" size={18} />
            {:else if p.type === 'coin'}
              <PixelIcon name="coin" size={18} />
            {:else if p.type === 'zzz'}
              <span class="zzz-tag num-font">Z</span>
            {:else}
              <PixelIcon name="star" size={18} />
            {/if}
          </div>
        {/each}
      </div>
    </div>

    <!-- 2x2 Status Bars -->
    <div class="stats-grid">
      <div class="stat-card pixel-box">
        <div class="stat-head">
          <PixelIcon name="meat" size={16} />
          <span>Fome</span>
          <span class="num-font stat-val">{Math.round(game.pet.stats.hunger)}%</span>
        </div>
        <div class="stat-track">
          <div
            class="stat-fill"
            style={`width: ${game.pet.stats.hunger}%; background: ${statColor(game.pet.stats.hunger)};`}
          ></div>
        </div>
      </div>

      <div class="stat-card pixel-box">
        <div class="stat-head">
          <PixelIcon name="heart" size={16} />
          <span>Alegria</span>
          <span class="num-font stat-val">{Math.round(game.pet.stats.happiness)}%</span>
        </div>
        <div class="stat-track">
          <div
            class="stat-fill"
            style={`width: ${game.pet.stats.happiness}%; background: ${statColor(game.pet.stats.happiness)};`}
          ></div>
        </div>
      </div>

      <div class="stat-card pixel-box">
        <div class="stat-head">
          <PixelIcon name="bolt" size={16} />
          <span>Energia</span>
          <span class="num-font stat-val">{Math.round(game.pet.stats.energy)}%</span>
        </div>
        <div class="stat-track">
          <div
            class="stat-fill"
            style={`width: ${game.pet.stats.energy}%; background: ${statColor(game.pet.stats.energy)};`}
          ></div>
        </div>
      </div>

      <div class="stat-card pixel-box">
        <div class="stat-head">
          <PixelIcon name="bubble" size={16} />
          <span>Higiene</span>
          <span class="num-font stat-val">{Math.round(game.pet.stats.hygiene)}%</span>
        </div>
        <div class="stat-track">
          <div
            class="stat-fill"
            style={`width: ${game.pet.stats.hygiene}%; background: ${statColor(game.pet.stats.hygiene)};`}
          ></div>
        </div>
      </div>
    </div>

    <!-- Food quick drawer -->
    {#if foodDrawerOpen}
      <div class="food-drawer pixel-box-soft">
        <div class="drawer-header">
          <span>Escolha uma comidinha</span>
          <button
            type="button"
            class="close-drawer"
            onclick={() => (foodDrawerOpen = false)}
            aria-label="Fechar menu de comidas"
          >
            ✕
          </button>
        </div>
        <div class="food-list">
          {#each FOODS as food (food.id)}
            <button
              type="button"
              class="food-btn pixel-btn"
              disabled={game.pet.coins < food.price}
              onclick={() => handleFeed(food.id)}
            >
              <PixelIcon name={food.icon} size={20} />
              <span class="food-name">{food.name}</span>
              <span class="food-price num-font">
                {food.price === 0 ? 'GRÁTIS' : `${food.price}m`}
              </span>
            </button>
          {/each}
        </div>
      </div>
    {/if}

    <!-- 4 Care Actions -->
    <div class="actions-grid">
      <button
        type="button"
        class="action-btn pixel-btn pixel-btn-primary"
        onclick={() => (foodDrawerOpen = !foodDrawerOpen)}
      >
        <PixelIcon name="meat" size={20} />
        <span>Comer</span>
      </button>

      <button
        type="button"
        class="action-btn pixel-btn pixel-btn-pink"
        onclick={() => game.petCompanion()}
      >
        <PixelIcon name="heart" size={20} />
        <span>Carinho</span>
      </button>

      <button
        type="button"
        class="action-btn pixel-btn pixel-btn-sky"
        onclick={() => game.giveBath()}
      >
        <PixelIcon name="bubble" size={20} />
        <span>Banho</span>
      </button>

      <button
        type="button"
        class="action-btn pixel-btn pixel-btn-purple"
        onclick={() => game.toggleSleep()}
      >
        <PixelIcon name="moon" size={20} />
        <span>{game.pet.isSleeping ? 'Acordar' : 'Dormir'}</span>
      </button>
    </div>
  </section>
{/if}

<style>
  .care-stage {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 10px 12px;
    overflow-y: auto;
  }

  .screen-bezel {
    padding: 6px;
    background: var(--bg-screen-bezel);
    flex-shrink: 0;
  }

  .stage-canvas {
    position: relative;
    width: 100%;
    aspect-ratio: 3 / 2;
    max-height: 245px;
    border: 3px solid #160e24;
    overflow: hidden;
    display: flex;
    align-items: flex-end;
    justify-content: center;
  }

  .mood-chip {
    position: absolute;
    top: 8px;
    left: 8px;
    z-index: 5;
    padding: 3px 8px;
    background: rgba(255, 255, 255, 0.92);
    border: 2px solid var(--border);
    font-size: 0.78rem;
    font-weight: 700;
  }

  .speech-bubble {
    position: absolute;
    top: 38px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 6;
    max-width: 82%;
    padding: 5px 10px;
    background: #ffffff;
    border: 2px solid var(--border);
    box-shadow: 2px 2px 0 var(--border);
    font-size: 0.85rem;
    font-weight: 700;
    text-align: center;
  }

  .pet-hitarea {
    position: relative;
    z-index: 4;
    background: transparent;
    border: none;
    padding: 0;
    margin-bottom: 12px;
    cursor: pointer;
    animation: pet-bounce 2s steps(4) infinite;
  }

  .pet-hitarea.is-sleeping {
    animation: none;
  }

  .pet-hitarea:active {
    transform: scale(0.95);
  }

  .poop-row {
    position: absolute;
    bottom: 10px;
    right: 12px;
    z-index: 5;
    display: flex;
    gap: 4px;
  }

  .poop-btn {
    background: rgba(255, 255, 255, 0.85);
    border: 2px solid var(--border);
    padding: 2px;
    cursor: pointer;
    animation: poop-wiggle 0.9s steps(2) infinite;
  }

  .particle {
    position: absolute;
    z-index: 8;
    pointer-events: none;
    animation: pixel-float-up 1s steps(8) forwards;
  }

  .zzz-tag {
    font-size: 1rem;
    font-weight: 700;
    color: #fde047;
    text-shadow: 2px 2px 0 #231934;
  }

  .stats-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }

  .stat-card {
    padding: 7px 9px;
    display: flex;
    flex-direction: column;
    gap: 5px;
  }

  .stat-head {
    display: flex;
    align-items: center;
    gap: 5px;
    font-size: 0.85rem;
    font-weight: 700;
  }

  .stat-val {
    margin-left: auto;
    font-size: 0.72rem;
    color: var(--ink-muted);
  }

  .stat-track {
    width: 100%;
    height: 9px;
    background: #e5ddc8;
    border: 2px solid var(--border);
    overflow: hidden;
  }

  .stat-fill {
    height: 100%;
    transition: width 220ms steps(6);
  }

  .food-drawer {
    padding: 8px;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .drawer-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-weight: 700;
    font-size: 0.88rem;
  }

  .close-drawer {
    background: #ffffff;
    border: 2px solid var(--border);
    width: 24px;
    height: 24px;
    font-weight: 700;
    cursor: pointer;
  }

  .food-list {
    display: flex;
    gap: 6px;
    overflow-x: auto;
    padding-bottom: 4px;
  }

  .food-btn {
    flex: 0 0 auto;
    flex-direction: column;
    padding: 6px 8px;
    min-width: 82px;
    gap: 3px;
  }

  .food-name {
    font-size: 0.76rem;
    text-align: center;
  }

  .food-price {
    font-size: 0.66rem;
    color: #92400e;
  }

  .actions-grid {
    margin-top: auto;
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 7px;
  }

  .action-btn {
    flex-direction: column;
    padding: 9px 4px;
    gap: 4px;
    font-size: 0.8rem;
  }
</style>
