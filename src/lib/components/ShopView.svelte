<script lang="ts">
  import { PALETTES, SCENES, WARDROBE_ITEMS } from '../data/catalog';
  import { gridToRects, ITEM_COLOR_MAP } from '../pixel/renderer';
  import type { WardrobeSlot } from '../pixel/types';
  import { game } from '../state/game.svelte';
  import PetSprite from './PetSprite.svelte';
  import PixelIcon from './PixelIcon.svelte';
  import SceneBackdrop from './SceneBackdrop.svelte';

  type ShopTab = 'wardrobe' | 'palette' | 'scene';

  let activeTab = $state<ShopTab>('wardrobe');
  let previewWardrobeId = $state<string | null>(null);
  let previewPaletteId = $state<string | null>(null);
  let previewSceneId = $state<string | null>(null);

  let previewEquipped = $derived.by(() => {
    if (!game.pet) return { hat: null, face: null, body: null, extra: null };
    if (!previewWardrobeId) return game.pet.equipped;
    const item = WARDROBE_ITEMS.find((i) => i.id === previewWardrobeId);
    if (!item) return game.pet.equipped;
    return {
      ...game.pet.equipped,
      [item.slot as WardrobeSlot]: item.id
    };
  });

  let effectivePalette = $derived(previewPaletteId ?? game.pet?.paletteId ?? 'caramelo');
  let effectiveScene = $derived(previewSceneId ?? game.pet?.sceneId ?? 'quarto-cozy');

  function clearPreviews() {
    previewWardrobeId = null;
    previewPaletteId = null;
    previewSceneId = null;
  }

  function handleTab(tab: ShopTab) {
    activeTab = tab;
    clearPreviews();
  }
</script>

{#if game.pet}
  <section class="shop-view">
    <div class="preview-card pixel-box">
      <div class="preview-stage">
        <SceneBackdrop sceneId={effectiveScene} isSleeping={false} />
        <span class="preview-label">Pré-visualização</span>
        <div class="preview-pet">
          <PetSprite
            species={game.pet.species}
            paletteId={effectivePalette}
            equipped={previewEquipped}
            size={104}
          />
        </div>
      </div>
    </div>

    <div class="shop-tabs">
      <button
        type="button"
        class={`pixel-btn ${activeTab === 'wardrobe' ? 'pixel-btn-primary' : ''}`}
        onclick={() => handleTab('wardrobe')}
      >
        Roupas
      </button>
      <button
        type="button"
        class={`pixel-btn ${activeTab === 'palette' ? 'pixel-btn-primary' : ''}`}
        onclick={() => handleTab('palette')}
      >
        Cores
      </button>
      <button
        type="button"
        class={`pixel-btn ${activeTab === 'scene' ? 'pixel-btn-primary' : ''}`}
        onclick={() => handleTab('scene')}
      >
        Cenários
      </button>
    </div>

    <div class="scroll-area shop-list">
      {#if activeTab === 'wardrobe'}
        {#each WARDROBE_ITEMS as item (item.id)}
          {@const owned = game.unlocked.wardrobe.includes(item.id)}
          {@const locked = game.pet.level < item.unlockLevel}
          {@const canAfford = game.pet.coins >= item.price}
          {@const rects = gridToRects(item.grid, ITEM_COLOR_MAP)}
          <div class={`shop-row pixel-box ${previewWardrobeId === item.id ? 'is-previewing' : ''}`}>
            <button
              type="button"
              class="row-preview-btn"
              onclick={() => {
                previewWardrobeId = previewWardrobeId === item.id ? null : item.id;
              }}
              title="Provar no pet"
            >
              <svg width="38" height="38" viewBox="0 0 24 24" shape-rendering="crispEdges">
                {#each rects as r}
                  <rect x={r.x} y={r.y} width={r.w} height="1" fill={r.color} />
                {/each}
              </svg>
            </button>

            <div class="row-info">
              <strong>{item.name}</strong>
              <span class="row-meta">
                {locked ? `Requer Nível ${item.unlockLevel}` : `Nível ${item.unlockLevel}+`}
              </span>
            </div>

            {#if owned}
              <button
                type="button"
                class="pixel-btn pixel-btn-mint row-cta"
                onclick={() => game.equipItem(item.slot, item.id)}
              >
                {game.pet.equipped[item.slot] === item.id ? 'Usando' : 'Equipar'}
              </button>
            {:else}
              <button
                type="button"
                class="pixel-btn pixel-btn-primary row-cta"
                disabled={locked || !canAfford}
                onclick={() => game.buyItem('wardrobe', item.id)}
              >
                <PixelIcon name="coin" size={14} />
                <span class="num-font">{item.price}</span>
              </button>
            {/if}
          </div>
        {/each}
      {:else if activeTab === 'palette'}
        {#each PALETTES.filter((p) => p.price > 0) as pal (pal.id)}
          {@const owned = game.unlocked.palettes.includes(pal.id)}
          {@const locked = game.pet.level < pal.unlockLevel}
          {@const canAfford = game.pet.coins >= pal.price}
          <div class={`shop-row pixel-box ${previewPaletteId === pal.id ? 'is-previewing' : ''}`}>
            <button
              type="button"
              class="row-preview-btn"
              onclick={() => {
                previewPaletteId = previewPaletteId === pal.id ? null : pal.id;
              }}
              title="Provar cor"
            >
              <div class="swatch-mini">
                <span style={`background: ${pal.colors.primary}`}></span>
                <span style={`background: ${pal.colors.accent}`}></span>
              </div>
            </button>

            <div class="row-info">
              <strong>{pal.name}</strong>
              <span class="row-meta">
                {locked ? `Requer Nível ${pal.unlockLevel}` : `Nível ${pal.unlockLevel}+`}
              </span>
            </div>

            {#if owned}
              <button
                type="button"
                class="pixel-btn pixel-btn-mint row-cta"
                onclick={() => game.equipPalette(pal.id)}
              >
                {game.pet.paletteId === pal.id ? 'Usando' : 'Aplicar'}
              </button>
            {:else}
              <button
                type="button"
                class="pixel-btn pixel-btn-primary row-cta"
                disabled={locked || !canAfford}
                onclick={() => game.buyItem('palette', pal.id)}
              >
                <PixelIcon name="coin" size={14} />
                <span class="num-font">{pal.price}</span>
              </button>
            {/if}
          </div>
        {/each}
      {:else}
        {#each SCENES.filter((s) => s.price > 0) as sc (sc.id)}
          {@const owned = game.unlocked.scenes.includes(sc.id)}
          {@const locked = game.pet.level < sc.unlockLevel}
          {@const canAfford = game.pet.coins >= sc.price}
          <div class={`shop-row pixel-box ${previewSceneId === sc.id ? 'is-previewing' : ''}`}>
            <button
              type="button"
              class="row-preview-btn"
              onclick={() => {
                previewSceneId = previewSceneId === sc.id ? null : sc.id;
              }}
              title="Visualizar cenário"
            >
              <div
                class="scene-mini"
                style={`background: ${sc.dayBg}; border-bottom: 6px solid ${sc.floorColor};`}
              ></div>
            </button>

            <div class="row-info">
              <strong>{sc.name}</strong>
              <span class="row-meta">
                {locked ? `Requer Nível ${sc.unlockLevel}` : sc.description}
              </span>
            </div>

            {#if owned}
              <button
                type="button"
                class="pixel-btn pixel-btn-mint row-cta"
                onclick={() => game.equipScene(sc.id)}
              >
                {game.pet.sceneId === sc.id ? 'Usando' : 'Usar'}
              </button>
            {:else}
              <button
                type="button"
                class="pixel-btn pixel-btn-primary row-cta"
                disabled={locked || !canAfford}
                onclick={() => game.buyItem('scene', sc.id)}
              >
                <PixelIcon name="coin" size={14} />
                <span class="num-font">{sc.price}</span>
              </button>
            {/if}
          </div>
        {/each}
      {/if}
    </div>
  </section>
{/if}

<style>
  .shop-view {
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
    height: 126px;
    border: 2px solid #160e24;
    overflow: hidden;
    display: flex;
    align-items: flex-end;
    justify-content: center;
  }

  .preview-label {
    position: absolute;
    top: 6px;
    left: 6px;
    z-index: 4;
    padding: 2px 6px;
    background: rgba(255, 255, 255, 0.9);
    border: 2px solid var(--border);
    font-size: 0.72rem;
    font-weight: 700;
  }

  .preview-pet {
    position: relative;
    z-index: 3;
    margin-bottom: 6px;
  }

  .shop-tabs {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 6px;
    flex-shrink: 0;
  }

  .shop-tabs .pixel-btn {
    padding: 7px 6px;
    font-size: 0.85rem;
  }

  .shop-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding-bottom: 6px;
  }

  .shop-row {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px;
  }

  .shop-row.is-previewing {
    background: #fef9c3;
  }

  .row-preview-btn {
    background: var(--bg-soft);
    border: 2px solid var(--border);
    padding: 3px;
    cursor: pointer;
    flex-shrink: 0;
  }

  .row-info {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .row-info strong {
    font-size: 0.92rem;
  }

  .row-meta {
    font-size: 0.75rem;
    color: var(--ink-muted);
    line-height: 1.2;
  }

  .row-cta {
    padding: 6px 10px;
    font-size: 0.82rem;
    flex-shrink: 0;
  }

  .swatch-mini {
    display: flex;
    gap: 2px;
    padding: 6px 2px;
  }

  .swatch-mini span {
    width: 15px;
    height: 22px;
    border: 2px solid var(--border);
  }

  .scene-mini {
    width: 38px;
    height: 30px;
    border: 2px solid var(--border);
  }
</style>
