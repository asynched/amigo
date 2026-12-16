<script lang="ts">
  import { playSfx } from '../audio/sfx';
  import { PALETTES, SCENES, WARDROBE_ITEMS } from '../data/catalog';
  import { getShopItemState, sortShopItems } from '../data/shopSort';
  import { gridToRects, ITEM_COLOR_MAP } from '../pixel/renderer';
  import type { WardrobeSlot } from '../pixel/types';
  import { game } from '../state/game.svelte';
  import PetSprite from './PetSprite.svelte';
  import PixelIcon from './PixelIcon.svelte';
  import SceneBackdrop from './SceneBackdrop.svelte';

  type ShopTab = 'wardrobe' | 'palette' | 'scene';
  type SlotFilter = 'all' | WardrobeSlot;

  const SLOT_FILTERS: { id: SlotFilter; label: string }[] = [
    { id: 'all', label: 'Todos' },
    { id: 'hat', label: 'Chapéu' },
    { id: 'face', label: 'Rosto' },
    { id: 'body', label: 'Roupa' },
    { id: 'extra', label: 'Extra' }
  ];

  let activeTab = $state<ShopTab>('wardrobe');
  let slotFilter = $state<SlotFilter>('all');
  let hideOwned = $state(false);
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

  let previewLabel = $derived.by(() => {
    if (previewWardrobeId) {
      return WARDROBE_ITEMS.find((w) => w.id === previewWardrobeId)?.name ?? null;
    }
    if (previewPaletteId) {
      return PALETTES.find((p) => p.id === previewPaletteId)?.name ?? null;
    }
    if (previewSceneId) {
      return SCENES.find((s) => s.id === previewSceneId)?.name ?? null;
    }
    return null;
  });

  let sortedWardrobe = $derived.by(() => {
    if (!game.pet) return [];
    const base =
      slotFilter === 'all'
        ? WARDROBE_ITEMS
        : WARDROBE_ITEMS.filter((i) => i.slot === slotFilter);
    return sortShopItems(base, {
      level: game.pet.level,
      coins: game.pet.coins,
      ownedIds: game.unlocked.wardrobe,
      hideOwned
    });
  });

  let sortedPalettes = $derived.by(() => {
    if (!game.pet) return [];
    return sortShopItems(
      PALETTES.filter((p) => p.price > 0),
      {
        level: game.pet.level,
        coins: game.pet.coins,
        ownedIds: game.unlocked.palettes,
        hideOwned
      }
    );
  });

  let sortedScenes = $derived.by(() => {
    if (!game.pet) return [];
    return sortShopItems(
      SCENES.filter((s) => s.price > 0),
      {
        level: game.pet.level,
        coins: game.pet.coins,
        ownedIds: game.unlocked.scenes,
        hideOwned
      }
    );
  });

  function slotHasAffordable(slot: SlotFilter): boolean {
    if (!game.pet) return false;
    const items = slot === 'all' ? WARDROBE_ITEMS : WARDROBE_ITEMS.filter((i) => i.slot === slot);
    return items.some(
      (i) =>
        getShopItemState(i, game.pet!.level, game.pet!.coins, game.unlocked.wardrobe) ===
        'affordable'
    );
  }

  function clearPreviews() {
    previewWardrobeId = null;
    previewPaletteId = null;
    previewSceneId = null;
  }

  function handleTab(tab: ShopTab) {
    activeTab = tab;
    clearPreviews();
    playSfx('tab', game.settings.soundEnabled);
  }

  function notifyMissingCoins(price: number) {
    if (!game.pet) return;
    game.pushToast(`Faltam ${price - game.pet.coins} moedas! Jogue minigames.`, 'warn');
    playSfx('locked', game.settings.soundEnabled);
  }

  function notifyLocked(unlockLevel: number) {
    game.pushToast(`Desbloqueia no nível ${unlockLevel}!`, 'warn');
    playSfx('locked', game.settings.soundEnabled);
  }
</script>

{#if game.pet}
  <section class="shop-view">
    <div class="preview-card pixel-box">
      <div class="preview-stage">
        <SceneBackdrop sceneId={effectiveScene} isSleeping={false} />
        <div class="preview-top">
          <span class="preview-label">
            {previewLabel ? `Provando: ${previewLabel}` : 'Pré-visualização'}
          </span>
          {#if previewLabel}
            <button
              type="button"
              class="reset-preview"
              onclick={clearPreviews}
              aria-label="Limpar pré-visualização"
            >
              ✕
            </button>
          {/if}
        </div>
        <div class="preview-pet">
          <PetSprite
            species={game.pet.species}
            paletteId={effectivePalette}
            equipped={previewEquipped}
            animation={previewLabel ? 'happy' : 'idle'}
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

    <div class="filter-bar">
      {#if activeTab === 'wardrobe'}
        <div class="slot-pills">
          {#each SLOT_FILTERS as sf (sf.id)}
            <button
              type="button"
              class={`slot-pill ${slotFilter === sf.id ? 'is-active' : ''}`}
              onclick={() => {
                slotFilter = sf.id;
                playSfx('tab', game.settings.soundEnabled);
              }}
            >
              <span>{sf.label}</span>
              {#if slotHasAffordable(sf.id)}
                <span class="avail-dot" aria-hidden="true"></span>
              {/if}
            </button>
          {/each}
        </div>
      {:else}
        <span class="sort-hint">Ordenado por disponibilidade, nível e preço</span>
      {/if}

      <button
        type="button"
        class={`hide-owned-btn ${hideOwned ? 'is-active' : ''}`}
        onclick={() => {
          hideOwned = !hideOwned;
          playSfx('click', game.settings.soundEnabled);
        }}
      >
        {hideOwned ? 'Só novos' : 'Ver todos'}
      </button>
    </div>

    <div class="scroll-area shop-list">
      {#if activeTab === 'wardrobe'}
        {#each sortedWardrobe as item (item.id)}
          {@const itemState = getShopItemState(item, game.pet.level, game.pet.coins, game.unlocked.wardrobe)}
          {@const rects = gridToRects(item.grid, ITEM_COLOR_MAP)}
          <div class={`shop-row pixel-box state-${itemState} ${previewWardrobeId === item.id ? 'is-previewing' : ''}`}>
            <button
              type="button"
              class="row-preview-area"
              onclick={() => {
                previewWardrobeId = previewWardrobeId === item.id ? null : item.id;
                playSfx('click', game.settings.soundEnabled);
              }}
              title="Provar no pet"
            >
              <div class={`thumb-box ${itemState === 'locked' ? 'is-dimmed' : ''}`}>
                <svg width="36" height="36" viewBox="0 0 24 24" shape-rendering="crispEdges">
                  {#each rects as r}
                    <rect x={r.x} y={r.y} width={r.w} height="1" fill={r.color} />
                  {/each}
                </svg>
                {#if itemState === 'locked'}
                  <span class="lock-overlay"><PixelIcon name="lock" size={14} /></span>
                {/if}
              </div>

              <div class="row-info">
                <strong>{item.name}</strong>
                <span class="row-meta">
                  {#if itemState === 'owned'}
                    <span class="meta-owned">
                      <PixelIcon name="check" size={11} /> No Closet
                    </span>
                  {:else if itemState === 'locked'}
                    <span class="num-font">{item.price}m</span> • Requer Nível {item.unlockLevel}
                  {:else if itemState === 'unaffordable'}
                    <span class="meta-short">Faltam {item.price - game.pet.coins}m</span> • Nv.{item.unlockLevel}+
                  {:else}
                    Disponível • Nv.{item.unlockLevel}+
                  {/if}
                </span>
              </div>
            </button>

            {#if itemState === 'owned'}
              <button
                type="button"
                class={`pixel-btn row-cta ${game.pet.equipped[item.slot] === item.id ? 'is-using-btn' : 'pixel-btn-mint'}`}
                onclick={() => game.equipItem(item.slot, item.id)}
              >
                {game.pet.equipped[item.slot] === item.id ? 'Usando' : 'Vestir'}
              </button>
            {:else if itemState === 'locked'}
              <button
                type="button"
                class="pixel-btn row-cta is-locked-btn"
                onclick={() => notifyLocked(item.unlockLevel)}
              >
                <PixelIcon name="lock" size={13} />
                <span class="num-font">Nv.{item.unlockLevel}</span>
              </button>
            {:else if itemState === 'unaffordable'}
              <button
                type="button"
                class="pixel-btn row-cta is-short-btn"
                onclick={() => notifyMissingCoins(item.price)}
              >
                <PixelIcon name="coin" size={14} />
                <span class="num-font">{item.price}</span>
              </button>
            {:else}
              <button
                type="button"
                class="pixel-btn pixel-btn-primary row-cta"
                onclick={() => game.buyItem('wardrobe', item.id)}
              >
                <PixelIcon name="coin" size={14} />
                <span class="num-font">{item.price}</span>
              </button>
            {/if}
          </div>
        {/each}
      {:else if activeTab === 'palette'}
        {#each sortedPalettes as pal (pal.id)}
          {@const itemState = getShopItemState(pal, game.pet.level, game.pet.coins, game.unlocked.palettes)}
          <div class={`shop-row pixel-box state-${itemState} ${previewPaletteId === pal.id ? 'is-previewing' : ''}`}>
            <button
              type="button"
              class="row-preview-area"
              onclick={() => {
                previewPaletteId = previewPaletteId === pal.id ? null : pal.id;
                playSfx('click', game.settings.soundEnabled);
              }}
              title="Provar cor"
            >
              <div class={`thumb-box ${itemState === 'locked' ? 'is-dimmed' : ''}`}>
                <div class="swatch-mini">
                  <span style={`background: ${pal.colors.primary}`}></span>
                  <span style={`background: ${pal.colors.accent}`}></span>
                </div>
                {#if itemState === 'locked'}
                  <span class="lock-overlay"><PixelIcon name="lock" size={14} /></span>
                {/if}
              </div>

              <div class="row-info">
                <strong>{pal.name}</strong>
                <span class="row-meta">
                  {#if itemState === 'owned'}
                    <span class="meta-owned">
                      <PixelIcon name="check" size={11} /> No Closet
                    </span>
                  {:else if itemState === 'locked'}
                    <span class="num-font">{pal.price}m</span> • Requer Nível {pal.unlockLevel}
                  {:else if itemState === 'unaffordable'}
                    <span class="meta-short">Faltam {pal.price - game.pet.coins}m</span> • Nv.{pal.unlockLevel}+
                  {:else}
                    Disponível • Nv.{pal.unlockLevel}+
                  {/if}
                </span>
              </div>
            </button>

            {#if itemState === 'owned'}
              <button
                type="button"
                class={`pixel-btn row-cta ${game.pet.paletteId === pal.id ? 'is-using-btn' : 'pixel-btn-mint'}`}
                onclick={() => game.equipPalette(pal.id)}
              >
                {game.pet.paletteId === pal.id ? 'Usando' : 'Aplicar'}
              </button>
            {:else if itemState === 'locked'}
              <button
                type="button"
                class="pixel-btn row-cta is-locked-btn"
                onclick={() => notifyLocked(pal.unlockLevel)}
              >
                <PixelIcon name="lock" size={13} />
                <span class="num-font">Nv.{pal.unlockLevel}</span>
              </button>
            {:else if itemState === 'unaffordable'}
              <button
                type="button"
                class="pixel-btn row-cta is-short-btn"
                onclick={() => notifyMissingCoins(pal.price)}
              >
                <PixelIcon name="coin" size={14} />
                <span class="num-font">{pal.price}</span>
              </button>
            {:else}
              <button
                type="button"
                class="pixel-btn pixel-btn-primary row-cta"
                onclick={() => game.buyItem('palette', pal.id)}
              >
                <PixelIcon name="coin" size={14} />
                <span class="num-font">{pal.price}</span>
              </button>
            {/if}
          </div>
        {/each}
      {:else}
        {#each sortedScenes as sc (sc.id)}
          {@const itemState = getShopItemState(sc, game.pet.level, game.pet.coins, game.unlocked.scenes)}
          <div class={`shop-row pixel-box state-${itemState} ${previewSceneId === sc.id ? 'is-previewing' : ''}`}>
            <button
              type="button"
              class="row-preview-area"
              onclick={() => {
                previewSceneId = previewSceneId === sc.id ? null : sc.id;
                playSfx('click', game.settings.soundEnabled);
              }}
              title="Visualizar cenário"
            >
              <div class={`thumb-box ${itemState === 'locked' ? 'is-dimmed' : ''}`}>
                <div
                  class="scene-mini"
                  style={`background: ${sc.dayBg}; border-bottom: 6px solid ${sc.floorColor};`}
                ></div>
                {#if itemState === 'locked'}
                  <span class="lock-overlay"><PixelIcon name="lock" size={14} /></span>
                {/if}
              </div>

              <div class="row-info">
                <strong>{sc.name}</strong>
                <span class="row-meta">
                  {#if itemState === 'owned'}
                    <span class="meta-owned">
                      <PixelIcon name="check" size={11} /> No Closet
                    </span>
                  {:else if itemState === 'locked'}
                    <span class="num-font">{sc.price}m</span> • Requer Nível {sc.unlockLevel}
                  {:else if itemState === 'unaffordable'}
                    <span class="meta-short">Faltam {sc.price - game.pet.coins}m</span> • Nv.{sc.unlockLevel}+
                  {:else}
                    {sc.description}
                  {/if}
                </span>
              </div>
            </button>

            {#if itemState === 'owned'}
              <button
                type="button"
                class={`pixel-btn row-cta ${game.pet.sceneId === sc.id ? 'is-using-btn' : 'pixel-btn-mint'}`}
                onclick={() => game.equipScene(sc.id)}
              >
                {game.pet.sceneId === sc.id ? 'Usando' : 'Usar'}
              </button>
            {:else if itemState === 'locked'}
              <button
                type="button"
                class="pixel-btn row-cta is-locked-btn"
                onclick={() => notifyLocked(sc.unlockLevel)}
              >
                <PixelIcon name="lock" size={13} />
                <span class="num-font">Nv.{sc.unlockLevel}</span>
              </button>
            {:else if itemState === 'unaffordable'}
              <button
                type="button"
                class="pixel-btn row-cta is-short-btn"
                onclick={() => notifyMissingCoins(sc.price)}
              >
                <PixelIcon name="coin" size={14} />
                <span class="num-font">{sc.price}</span>
              </button>
            {:else}
              <button
                type="button"
                class="pixel-btn pixel-btn-primary row-cta"
                onclick={() => game.buyItem('scene', sc.id)}
              >
                <PixelIcon name="coin" size={14} />
                <span class="num-font">{sc.price}</span>
              </button>
            {/if}
          </div>
        {/each}
      {/if}

      {#if (activeTab === 'wardrobe' && sortedWardrobe.length === 0) || (activeTab === 'palette' && sortedPalettes.length === 0) || (activeTab === 'scene' && sortedScenes.length === 0)}
        <div class="empty-shop pixel-box-soft">
          <span>Você já comprou todos os itens desta aba!</span>
        </div>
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

  .reset-preview {
    pointer-events: auto;
    width: 26px;
    height: 26px;
    background: #ffffff;
    border: 2px solid var(--border);
    font-weight: 700;
    cursor: pointer;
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
    font-size: 0.84rem;
  }

  .filter-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    flex-shrink: 0;
  }

  .slot-pills {
    display: flex;
    gap: 4px;
    overflow-x: auto;
    flex: 1;
    min-width: 0;
  }

  .slot-pill {
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: 3px;
    padding: 4px 7px;
    background: #f2e8cf;
    border: 2px solid var(--border);
    font-size: 0.7rem;
    font-weight: 700;
    cursor: pointer;
    flex-shrink: 0;
  }

  .slot-pill.is-active {
    background: var(--accent-gold);
  }

  .avail-dot {
    width: 6px;
    height: 6px;
    background: #16a34a;
  }

  .sort-hint {
    font-size: 0.72rem;
    color: var(--ink-muted);
    font-weight: 700;
  }

  .hide-owned-btn {
    padding: 4px 7px;
    background: #ffffff;
    border: 2px solid var(--border);
    font-size: 0.7rem;
    font-weight: 700;
    cursor: pointer;
    flex-shrink: 0;
  }

  .hide-owned-btn.is-active {
    background: #bbf7d0;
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
    padding: 7px 8px;
  }

  .shop-row.state-owned {
    background: #f0fdf4;
  }

  .shop-row.state-unaffordable {
    background: #fffcf4;
  }

  .shop-row.state-locked {
    background: #ebe4d3;
    border-color: #6b5e80;
  }

  .shop-row.is-previewing {
    background: #fef9c3;
  }

  .row-preview-area {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 8px;
    background: transparent;
    border: none;
    padding: 0;
    text-align: left;
    cursor: pointer;
  }

  .thumb-box {
    position: relative;
    width: 44px;
    height: 44px;
    background: var(--bg-soft);
    border: 2px solid var(--border);
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  .thumb-box.is-dimmed {
    opacity: 0.65;
  }

  .lock-overlay {
    position: absolute;
    bottom: -3px;
    right: -3px;
    background: #231934;
    padding: 2px;
    display: flex;
  }

  .row-info {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .row-info strong {
    font-size: 0.9rem;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .row-meta {
    font-size: 0.73rem;
    color: var(--ink-muted);
    line-height: 1.2;
  }

  .meta-owned {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    color: #15803d;
    font-weight: 700;
  }

  .meta-short {
    color: #b91c1c;
    font-weight: 700;
  }

  .row-cta {
    padding: 6px 9px;
    font-size: 0.8rem;
    flex-shrink: 0;
    min-height: 36px;
  }

  .is-using-btn {
    background: #231934;
    color: #fde047;
  }

  .is-short-btn {
    background: #fde68a;
    opacity: 0.86;
  }

  .is-locked-btn {
    background: #3b2a56;
    color: #e9d5ff;
  }

  .swatch-mini {
    display: flex;
    gap: 2px;
  }

  .swatch-mini span {
    width: 14px;
    height: 22px;
    border: 2px solid var(--border);
  }

  .scene-mini {
    width: 34px;
    height: 28px;
    border: 2px solid var(--border);
  }

  .empty-shop {
    padding: 14px;
    text-align: center;
    font-weight: 700;
    font-size: 0.88rem;
  }
</style>
