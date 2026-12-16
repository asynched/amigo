<script lang="ts">
  import CareStage from '$lib/components/CareStage.svelte';
  import ClosetView from '$lib/components/ClosetView.svelte';
  import GamesHub from '$lib/components/GamesHub.svelte';
  import Onboarding from '$lib/components/Onboarding.svelte';
  import PixelIcon from '$lib/components/PixelIcon.svelte';
  import SettingsModal from '$lib/components/SettingsModal.svelte';
  import ShopView from '$lib/components/ShopView.svelte';
  import ToastBanner from '$lib/components/ToastBanner.svelte';
  import TopHud from '$lib/components/TopHud.svelte';
  import type { PixelIconId } from '$lib/pixel/icons';
  import { game, type TabId } from '$lib/state/game.svelte';

  const NAV_ITEMS: { id: TabId; label: string; icon: PixelIconId }[] = [
    { id: 'home', label: 'Casa', icon: 'home' },
    { id: 'games', label: 'Jogar', icon: 'gamepad' },
    { id: 'closet', label: 'Closet', icon: 'shirt' },
    { id: 'shop', label: 'Loja', icon: 'shop' }
  ];
</script>

{#if !game.pet}
  <Onboarding />
{:else}
  <TopHud />
  <ToastBanner />

  <div class="tab-content">
    {#if game.activeTab === 'home'}
      <CareStage />
    {:else if game.activeTab === 'games'}
      <GamesHub />
    {:else if game.activeTab === 'closet'}
      <ClosetView />
    {:else}
      <ShopView />
    {/if}
  </div>

  {#if game.activeMinigame === null}
    <nav class="bottom-nav" aria-label="Navegação principal">
      {#each NAV_ITEMS as nav (nav.id)}
        <button
          type="button"
          class={`nav-btn ${game.activeTab === nav.id ? 'is-active' : ''}`}
          onclick={() => game.setTab(nav.id)}
          aria-current={game.activeTab === nav.id ? 'page' : undefined}
        >
          <PixelIcon name={nav.icon} size={20} />
          <span>{nav.label}</span>
        </button>
      {/each}
    </nav>
  {/if}
{/if}

<SettingsModal />

<style>
  .tab-content {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .bottom-nav {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 6px;
    padding: 8px 10px;
    background: #231934;
    border-top: 3px solid #140d21;
    flex-shrink: 0;
  }

  .nav-btn {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3px;
    padding: 6px 4px;
    background: #3b2a56;
    color: #e9d5ff;
    border: 2px solid #0e0917;
    box-shadow: 0 2px 0 #0e0917;
    font-weight: 700;
    font-size: 0.78rem;
    cursor: pointer;
  }

  .nav-btn.is-active {
    background: #fde047;
    color: #231934;
    transform: translateY(-2px);
  }

  .nav-btn:active {
    transform: translateY(2px);
    box-shadow: 0 0 0 #0e0917;
  }
</style>
