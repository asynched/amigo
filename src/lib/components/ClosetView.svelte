<script lang="ts">
  import { playSfx } from '../audio/sfx';
  import { PALETTES, SCENES, WARDROBE_ITEMS } from '../data/catalog';
  import { gridToRects, ITEM_COLOR_MAP } from '../pixel/renderer';
  import type { WardrobeSlot } from '../pixel/types';
  import { game } from '../state/game.svelte';
  import PetSprite from './PetSprite.svelte';
  import PixelIcon from './PixelIcon.svelte';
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

  function tabProgress(tab: ClosetTab): string {
    if (tab === 'palette') {
      return `${game.unlocked.palettes.length}/${PALETTES.length}`;
    }
    if (tab === 'scene') {
      return `${game.unlocked.scenes.length}/${SCENES.length}`;
    }
    const allInSlot = WARDROBE_ITEMS.filter((w) => w.slot === tab);
    const ownedInSlot = allInSlot.filter((w) => game.unlocked.wardrobe.includes(w.id));
    return `${ownedInSlot.length}/${allInSlot.length}`;
  }

  let hasAnyWardrobeEquipped = $derived(
    Boolean(
      game.pet &&
        (game.pet.equipped.hat ||
          game.pet.equipped.face ||
          game.pet.equipped.body ||
          game.pet.equipped.extra)
    )
  );

  function clearOutfit() {
    if (!game.pet) return;
    game.equipItem('hat', null);
    game.equipItem('face', null);
    game.equipItem('body', null);
    game.equipItem('extra', null);
    game.pushToast('Visual limpo!', 'info');
  }

  let ownedWardrobe = $derived(
    WARDROBE_ITEMS.filter(
      (item) =>
        item.slot === activeCategory && game.unlocked.wardrobe.includes(item.id)
    ).sort((a, b) => a.unlockLevel - b.unlockLevel || a.price - b.price)
  );

  let ownedPalettes = $derived(
    PALETTES.filter((pal) => game.unlocked.palettes.includes(pal.id)).sort(
      (a, b) => a.unlockLevel - b.unlockLevel || a.price - b.price
    )
  );

  let ownedScenes = $derived(
    SCENES.filter((sc) => game.unlocked.scenes.includes(sc.id)).sort(
      (a, b) => a.unlockLevel - b.unlockLevel || a.price - b.price
    )
  );
</script>

{#if game.pet}
  <section class="closet-view">
    <div class="preview-card pixel-box">
      <div class="preview-stage">
        <SceneBackdrop sceneId={game.pet.sceneId} isSleeping={false} />
        <div class="preview-top">
          <span class="preview-label">Visual Atual</span>
          {#if hasAnyWardrobeEquipped}
            <button type="button" class="clear-look-btn" onclick={clearOutfit}>
              Limpar look
            </button>
          {/if}
        </div>
        <div class="preview-pet">
          <PetSprite
            species={game.pet.species}
            paletteId={game.pet.paletteId}
            equipped={game.pet.equipped}
            animation="idle"
            size={104}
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
          onclick={() => {
            activeCategory = tab.id;
            playSfx('tab', game.settings.soundEnabled);
          }}
        >
          <span>{tab.label}</span>
          <span class="tab-count num-font">{tabProgress(tab.id)}</span>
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
            <div class="none-icon">
              <PixelIcon name="none" size={28} />
            </div>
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
        {:else}
          <button
            type="button"
            class="pixel-btn shop-link-btn"
            onclick={() => game.setTab('shop')}
          >
            Ver mais novidades na Loja ▶
          </button>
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
    gap: 8px;
    padding: 10px 12px;
  }

  .preview-card {
    padding: 5px;
    background: var(--bg-screen-bezel);
    flex-shrink: 0;
  }

  .preview-stage {
    position: relative;
    height: 130px;
    border: 2px solid #160e24;
    overflow: hidden;
    display: flex;
    align-items: flex-end;
    justify-content: center;
  }

  .preview-top {
    position: absolute;
    top: 6px;
    left: 6px;
    right: 6px;
    z-index: 4;
    display: flex;
    align-items: center;
    justify-content: space-between;
    pointer-events: none;
  }

  .preview-label {
    padding: 2px 7px;
    background: rgba(255, 255, 255, 0.92);
    border: 2px solid var(--border);
    font-size: 0.72rem;
    font-weight: 700;
  }

  .clear-look-btn {
    pointer-events: auto;
    padding: 2px 7px;
    background: #fecaca;
    border: 2px solid var(--border);
    font-size: 0.7rem;
    font-weight: 700;
    cursor: pointer;
  }

  .preview-pet {
    position: relative;
    z-index: 3;
    margin-bottom: 6px;
  }

  .cat-tabs {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 6px;
    flex-shrink: 0;
  }

  .cat-tab {
    padding: 5px 4px;
    font-size: 0.78rem;
    gap: 4px;
  }

  .cat-tab.is-active {
    background: var(--accent-gold);
  }

  .tab-count {
    font-size: 0.62rem;
    opacity: 0.75;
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
    font-size: 0.85rem;
    text-align: center;
  }

  .item-tag {
    font-size: 0.64rem;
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
    height: 42px;
    display: flex;
    align-items: center;
    justify-content: center;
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

  .shop-link-btn {
    width: 100%;
    margin-top: 6px;
    padding: 8px;
    font-size: 0.8rem;
    background: #fef9c3;
  }
</style>
