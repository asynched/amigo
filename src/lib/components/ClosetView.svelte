<script lang="ts">
  import { PALETTES, SCENES, WARDROBE_ITEMS } from '../data/catalog';
  import { gridToRects, ITEM_COLOR_MAP } from '../pixel/renderer';
  import type { WardrobeSlot } from '../pixel/types';
  import { game } from '../state/game.svelte';
  import PetSprite from './PetSprite.svelte';
  import SceneBackdrop from './SceneBackdrop.svelte';

  type ClosetTab = WardrobeSlot | 'palette' | 'scene';

  let activeCategory = $state<ClosetTab>('hat');

  const TABS: { id: ClosetTab; label: string }[] = [
    { id: 'hat', label: 'Chapéu' },
    { id: 'face', label: 'Rosto' },
    { id: 'body', label: 'Roupa' },
    { id: 'extra', label: 'Extra' },
    { id: 'palette', label: 'Cores' },
    { id: 'scene', label: 'Cenário' }
  ];

  let ownedWardrobe = $derived(
    WARDROBE_ITEMS.filter(
      (item) =>
        item.slot === activeCategory && game.unlocked.wardrobe.includes(item.id)
    )
  );

  let ownedPalettes = $derived(
    PALETTES.filter((pal) => game.unlocked.palettes.includes(pal.id))
  );

  let ownedScenes = $derived(
    SCENES.filter((sc) => game.unlocked.scenes.includes(sc.id))
  );
</script>

{#if game.pet}
  <section class="closet-view">
    <div class="preview-card pixel-box">
      <div class="preview-stage">
        <SceneBackdrop sceneId={game.pet.sceneId} isSleeping={false} />
        <div class="preview-pet">
          <PetSprite
            species={game.pet.species}
            paletteId={game.pet.paletteId}
            equipped={game.pet.equipped}
            size={106}
          />
        </div>
      </div>
    </div>

    <div class="cat-tabs" role="tablist">
      {#each TABS as tab (tab.id)}
        <button
          type="button"
          role="tab"
          aria-selected={activeCategory === tab.id}
          class={`cat-tab pixel-btn ${activeCategory === tab.id ? 'is-active' : ''}`}
          onclick={() => (activeCategory = tab.id)}
        >
          {tab.label}
        </button>
      {/each}
    </div>

    <div class="scroll-area items-container">
      {#if activeCategory === 'palette'}
        <div class="item-grid">
          {#each ownedPalettes as pal (pal.id)}
            {@const equipped = game.pet.paletteId === pal.id}
            <button
              type="button"
              class={`item-card pixel-btn ${equipped ? 'is-equipped' : ''}`}
              onclick={() => game.equipPalette(pal.id)}
            >
              <div class="swatch-row">
                <span style={`background: ${pal.colors.primary}`}></span>
                <span style={`background: ${pal.colors.secondary}`}></span>
                <span style={`background: ${pal.colors.accent}`}></span>
              </div>
              <span class="item-title">{pal.name}</span>
              <span class="item-tag num-font">{equipped ? 'EM USO' : 'USAR'}</span>
            </button>
          {/each}
        </div>
      {:else if activeCategory === 'scene'}
        <div class="item-grid">
          {#each ownedScenes as sc (sc.id)}
            {@const equipped = game.pet.sceneId === sc.id}
            <button
              type="button"
              class={`item-card pixel-btn ${equipped ? 'is-equipped' : ''}`}
              onclick={() => game.equipScene(sc.id)}
            >
              <div class="scene-thumb" style={`background: ${sc.dayBg}; border-bottom: 8px solid ${sc.floorColor};`}></div>
              <span class="item-title">{sc.name}</span>
              <span class="item-tag num-font">{equipped ? 'EM USO' : 'USAR'}</span>
            </button>
          {/each}
        </div>
      {:else}
        <div class="item-grid">
          <button
            type="button"
            class={`item-card pixel-btn ${game.pet.equipped[activeCategory] === null ? 'is-equipped' : ''}`}
            onclick={() => game.equipItem(activeCategory as WardrobeSlot, null)}
          >
            <div class="none-icon">∅</div>
            <span class="item-title">Sem nada</span>
            <span class="item-tag num-font">
              {game.pet.equipped[activeCategory] === null ? 'EM USO' : 'TIRAR'}
            </span>
          </button>

          {#each ownedWardrobe as item (item.id)}
            {@const equipped = game.pet.equipped[item.slot] === item.id}
            {@const rects = gridToRects(item.grid, ITEM_COLOR_MAP)}
            <button
              type="button"
              class={`item-card pixel-btn ${equipped ? 'is-equipped' : ''}`}
              onclick={() => game.equipItem(item.slot, item.id)}
            >
              <svg width="42" height="42" viewBox="0 0 24 24" shape-rendering="crispEdges">
                {#each rects as r}
                  <rect x={r.x} y={r.y} width={r.w} height="1" fill={r.color} />
                {/each}
              </svg>
              <span class="item-title">{item.name}</span>
              <span class="item-tag num-font">{equipped ? 'EM USO' : 'VESTIR'}</span>
            </button>
          {/each}
        </div>

        {#if ownedWardrobe.length === 0}
          <div class="empty-hint pixel-box-soft">
            <p>Você ainda não comprou itens desta categoria.</p>
            <button
              type="button"
              class="pixel-btn pixel-btn-primary"
              onclick={() => game.setTab('shop')}
            >
              Ir para a Loja
            </button>
          </div>
        {/if}
      {/if}
    </div>
  </section>
{/if}

<style>
  .closet-view {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 10px 12px;
  }

  .preview-card {
    padding: 5px;
    background: var(--bg-screen-bezel);
    flex-shrink: 0;
  }

  .preview-stage {
    position: relative;
    height: 136px;
    border: 2px solid #160e24;
    overflow: hidden;
    display: flex;
    align-items: flex-end;
    justify-content: center;
  }

  .preview-pet {
    position: relative;
    z-index: 3;
    margin-bottom: 8px;
  }

  .cat-tabs {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 6px;
    flex-shrink: 0;
  }

  .cat-tab {
    padding: 6px 4px;
    font-size: 0.82rem;
  }

  .cat-tab.is-active {
    background: var(--accent-gold);
  }

  .items-container {
    padding-right: 2px;
  }

  .item-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 8px;
    padding-bottom: 6px;
  }

  .item-card {
    flex-direction: column;
    padding: 10px 8px;
    gap: 6px;
  }

  .item-card.is-equipped {
    background: #bbf7d0;
  }

  .item-title {
    font-size: 0.86rem;
    text-align: center;
  }

  .item-tag {
    font-size: 0.65rem;
    padding: 2px 6px;
    background: #231934;
    color: #ffffff;
  }

  .swatch-row {
    display: flex;
    gap: 4px;
  }

  .swatch-row span {
    width: 18px;
    height: 18px;
    border: 2px solid var(--border);
  }

  .scene-thumb {
    width: 56px;
    height: 36px;
    border: 2px solid var(--border);
  }

  .none-icon {
    font-size: 1.5rem;
    line-height: 42px;
    color: var(--ink-muted);
  }

  .empty-hint {
    margin-top: 10px;
    padding: 12px;
    text-align: center;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
  }

  .empty-hint p {
    margin: 0;
    font-size: 0.9rem;
  }
</style>
