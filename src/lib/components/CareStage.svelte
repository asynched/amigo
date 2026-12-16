<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { FOODS, getFoodById } from '../data/catalog';
  import { SPECIES_PERSONALITY } from '../data/personalities';
  import { downloadPetPhotoCard } from '../pixel/photoCard';
  import type { AnimationState } from '../pixel/types';
  import { game } from '../state/game.svelte';
  import type { PetMood } from '../state/simulation';
  import PetSprite from './PetSprite.svelte';
  import PixelIcon from './PixelIcon.svelte';
  import SceneBackdrop from './SceneBackdrop.svelte';

  type ActionMode = 'care' | 'fun';

  let foodDrawerOpen = $state(false);
  let actionMode = $state<ActionMode>('care');
  let petX = $state(50);
  let facingLeft = $state(false);
  let isWalking = $state(false);
  let spontaneousAnim = $state<AnimationState | null>(null);
  let nowTick = $state(Date.now());

  let poseTimer: ReturnType<typeof setTimeout> | null = null;
  let walkTimer: ReturnType<typeof setTimeout> | null = null;

  const MOOD_LABELS: Record<PetMood, string> = {
    sleeping: 'Dormindo... Zzz',
    sad: 'Tristonho (precisa de carinho)',
    hungry: 'Com fominha!',
    dirty: 'Precisando de banho',
    tired: 'Com soninho',
    happy: 'Felizinho',
    ecstatic: 'Radiante!'
  };

  let personality = $derived(game.pet ? SPECIES_PERSONALITY[game.pet.species] : null);
  let favoriteFood = $derived(personality ? getFoodById(personality.favoriteFoodId) : null);

  let exploreRemainingSec = $derived(
    Math.max(0, Math.ceil((game.exploreCooldownUntil - nowTick) / 1000))
  );
  let playReady = $derived(nowTick >= game.playCooldownUntil);
  let danceReady = $derived(nowTick >= game.danceCooldownUntil);
  let chatReady = $derived(nowTick >= game.chatCooldownUntil);

  let petAnimation = $derived.by<AnimationState>(() => {
    if (!game.pet) return 'idle';
    if (game.pet.isSleeping) return 'sleep';

    if (game.activeActionAnim === 'eat') {
      return game.transientExpression === 'excited' || game.transientExpression === 'happy'
        ? game.transientExpression
        : 'eat';
    }
    if (game.activeActionAnim === 'bath') return 'bath';
    if (game.activeActionAnim === 'play') return 'play';
    if (game.activeActionAnim === 'dance') {
      return game.transientExpression === 'happy' ? 'happy' : 'dance';
    }
    if (game.activeActionAnim === 'explore-out') return 'walk';
    if (game.activeActionAnim === 'explore-in') return 'excited';

    if (game.transientExpression) {
      if (game.transientExpression === 'idle1' || game.transientExpression === 'idle2') {
        return 'idle';
      }
      return game.transientExpression;
    }

    if (isWalking) return 'walk';
    if (spontaneousAnim) return spontaneousAnim;
    if (game.mood === 'sad' || game.mood === 'hungry') return 'sad';
    return 'idle';
  });

  let motionClass = $derived.by(() => {
    if (!game.pet || game.pet.isSleeping) return '';
    if (game.activeActionAnim === 'explore-out') return 'anim-explore-out';
    if (game.activeActionAnim === 'explore-in') return 'anim-explore-in';
    return '';
  });

  let walkTransitionMs = $derived.by(() => {
    if (!personality) return 900;
    if (personality.movementStyle === 'dash') return 580;
    if (personality.movementStyle === 'hop') return 720;
    if (personality.movementStyle === 'prowl') return 1150;
    return 860;
  });

  onMount(() => {
    const cooldownClock = setInterval(() => {
      nowTick = Date.now();
    }, 500);

    const wanderClock = setInterval(() => {
      if (!game.pet || game.pet.isSleeping) return;
      if (game.activeActionAnim !== 'none' || game.activeConversation || foodDrawerOpen) return;

      const roll = Math.random();
      if (roll < 0.56) {
        const nextX = Math.round(22 + Math.random() * 56);
        if (Math.abs(nextX - petX) >= 6) {
          facingLeft = nextX < petX;
          petX = nextX;
          isWalking = true;
          if (walkTimer) clearTimeout(walkTimer);
          walkTimer = setTimeout(() => {
            isWalking = false;
          }, walkTransitionMs);
        }
      } else if (roll < 0.84) {
        const poses: AnimationState[] = ['happy', 'play', 'shy'];
        spontaneousAnim = poses[Math.floor(Math.random() * poses.length)];
        if (poseTimer) clearTimeout(poseTimer);
        poseTimer = setTimeout(() => {
          spontaneousAnim = null;
        }, 1250);
      } else if (!game.speechBubble && personality) {
        const lines = personality.moodLines[game.mood];
        game.showSpeech(lines[Math.floor(Math.random() * lines.length)], 2400);
      }
    }, 3200);

    return () => {
      clearInterval(cooldownClock);
      clearInterval(wanderClock);
    };
  });

  onDestroy(() => {
    if (poseTimer) clearTimeout(poseTimer);
    if (walkTimer) clearTimeout(walkTimer);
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

  function toggleFoodDrawer() {
    foodDrawerOpen = !foodDrawerOpen;
    if (foodDrawerOpen) game.closeConversation();
  }

  function handleOpenChat() {
    foodDrawerOpen = false;
    game.openConversation();
  }

  function handleTakePhoto() {
    if (!game.pet) return;
    downloadPetPhotoCard(game.pet);
    game.triggerPhotoFlash();
  }

  function handleSwitchMode(mode: ActionMode) {
    actionMode = mode;
    foodDrawerOpen = false;
    if (mode === 'care') {
      game.closeConversation();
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

        <!-- Camera Polaroid export button -->
        <button
          type="button"
          class="camera-btn"
          onclick={handleTakePhoto}
          title="Tirar Foto Polaroid PNG"
          aria-label="Tirar foto do amigo"
        >
          <PixelIcon name="camera" size={18} />
        </button>

        <!-- Speech bubble -->
        {#if game.speechBubble}
          <div class="speech-bubble" role="status">
            {game.speechBubble}
          </div>
        {/if}

        <!-- Interactive Pet -->
        <div
          class="pet-mover"
          style={`left: ${game.pet.isSleeping ? 50 : petX}%; transition: left ${walkTransitionMs}ms steps(8);`}
        >
          <button
            type="button"
            class={`pet-hitarea ${motionClass}`}
            onclick={() => game.petCompanion()}
            aria-label={`Fazer carinho em ${game.pet.name}`}
          >
            <PetSprite
              species={game.pet.species}
              paletteId={game.pet.paletteId}
              equipped={game.pet.equipped}
              animation={petAnimation}
              flipX={facingLeft}
              size={124}
            />
          </button>

          {#if game.activeActionAnim === 'eat' && game.activeFoodIcon}
            <div class="action-prop prop-food">
              <PixelIcon name={game.activeFoodIcon} size={26} />
            </div>
          {:else if game.activeActionAnim === 'play'}
            <div class="action-prop prop-ball">
              <PixelIcon name="ball" size={24} />
            </div>
          {/if}
        </div>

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
            {:else if p.type === 'note'}
              <PixelIcon name="note" size={18} />
            {:else if p.type === 'drop'}
              <PixelIcon name="drop" size={16} />
            {:else if p.type === 'ball'}
              <PixelIcon name="ball" size={18} />
            {:else if p.type === 'zzz'}
              <span class="zzz-tag num-font">Z</span>
            {:else}
              <PixelIcon name="star" size={18} />
            {/if}
          </div>
        {/each}

        {#if game.cameraFlash}
          <div class="camera-flash-overlay" aria-hidden="true"></div>
        {/if}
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
          <PixelIcon name="smile" size={16} />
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

    <!-- Floating Food Bottom Sheet -->
    {#if foodDrawerOpen}
      <div class="floating-sheet pixel-box-soft" role="dialog" aria-label="Menu de comidas">
        <div class="drawer-header">
          <span>Comidinhas {favoriteFood ? `(★ ${favoriteFood.name})` : ''}</span>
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
            {@const isFav = personality?.favoriteFoodId === food.id}
            <button
              type="button"
              class={`food-btn pixel-btn ${isFav ? 'is-fav' : ''}`}
              disabled={game.pet.coins < food.price}
              onclick={() => handleFeed(food.id)}
              title={isFav ? 'Comida favorita! (+bônus)' : food.name}
            >
              {#if isFav}
                <span class="fav-badge" aria-label="Favorita">★</span>
              {/if}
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

    <!-- Floating Interactive Conversation Sheet -->
    {#if game.activeConversation}
      <div class="floating-sheet pixel-box-soft" role="dialog" aria-label="Conversa com amigo">
        <div class="drawer-header">
          <span>{game.pet.name} quer conversar!</span>
          <button
            type="button"
            class="close-drawer"
            onclick={() => game.closeConversation()}
            aria-label="Fechar conversa"
          >
            ✕
          </button>
        </div>
        <p class="conv-prompt">"{game.activeConversation.prompt}"</p>
        <div class="conv-options">
          {#each game.activeConversation.options as opt, idx (opt.label)}
            <button
              type="button"
              class="pixel-btn pixel-btn-sky conv-opt-btn"
              onclick={() => game.answerConversation(idx)}
            >
              {opt.label}
            </button>
          {/each}
        </div>
      </div>
    {/if}

    <!-- Action Mode Switcher + 4 Action Buttons -->
    <div class="actions-dock">
      <div class="mode-switcher" role="tablist" aria-label="Modo de ações">
        <button
          type="button"
          role="tab"
          aria-selected={actionMode === 'care'}
          class={`mode-tab pixel-btn ${actionMode === 'care' ? 'is-active' : ''}`}
          onclick={() => handleSwitchMode('care')}
        >
          Cuidar
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={actionMode === 'fun'}
          class={`mode-tab pixel-btn ${actionMode === 'fun' ? 'is-active' : ''}`}
          onclick={() => handleSwitchMode('fun')}
        >
          Diversão
        </button>
      </div>

      {#if actionMode === 'care'}
        <div class="actions-grid">
          <button
            type="button"
            class={`action-btn pixel-btn pixel-btn-primary ${foodDrawerOpen ? 'is-pressed' : ''}`}
            onclick={toggleFoodDrawer}
          >
            <PixelIcon name="bowl" size={20} />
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
            <PixelIcon name={game.pet.isSleeping ? 'sun' : 'moon'} size={20} />
            <span>{game.pet.isSleeping ? 'Acordar' : 'Dormir'}</span>
          </button>
        </div>
      {:else}
        <div class="actions-grid">
          <button
            type="button"
            class="action-btn pixel-btn pixel-btn-mint"
            onclick={() => game.playTrick()}
          >
            {#if playReady}
              <span class="xp-pip num-font">+XP</span>
            {/if}
            <PixelIcon name="ball" size={20} />
            <span>Brincar</span>
          </button>

          <button
            type="button"
            class="action-btn pixel-btn pixel-btn-pink"
            onclick={() => game.dance()}
          >
            {#if danceReady}
              <span class="xp-pip num-font">+XP</span>
            {/if}
            <PixelIcon name="note" size={20} />
            <span>Dançar</span>
          </button>

          <button
            type="button"
            class="action-btn pixel-btn pixel-btn-sky"
            onclick={handleOpenChat}
          >
            {#if chatReady}
              <span class="xp-pip num-font">+XP</span>
            {/if}
            <PixelIcon name="chat" size={20} />
            <span>Conversar</span>
          </button>

          <button
            type="button"
            class="action-btn pixel-btn pixel-btn-primary"
            onclick={() => game.exploreAdventure()}
          >
            {#if exploreRemainingSec === 0}
              <span class="xp-pip num-font">+m</span>
            {/if}
            <PixelIcon name="compass" size={20} />
            <span>{exploreRemainingSec > 0 ? `${exploreRemainingSec}s` : 'Explorar'}</span>
          </button>
        </div>
      {/if}
    </div>
  </section>
{/if}

<style>
  .care-stage {
    position: relative;
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 10px 12px;
    overflow: hidden;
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
    max-height: clamp(168px, 27dvh, 224px);
    border: 3px solid #160e24;
    overflow: hidden;
  }

  .mood-chip {
    position: absolute;
    top: 8px;
    left: 8px;
    z-index: 5;
    padding: 3px 8px;
    background: rgba(255, 255, 255, 0.92);
    border: 2px solid var(--border);
    font-size: 0.74rem;
    font-weight: 700;
  }

  .camera-btn {
    position: absolute;
    top: 8px;
    right: 8px;
    z-index: 6;
    width: 38px;
    height: 38px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgba(255, 255, 255, 0.94);
    border: 2px solid var(--border);
    box-shadow: 2px 2px 0 var(--border);
    cursor: pointer;
    padding: 0;
  }

  .camera-btn:active {
    transform: translateY(2px);
    box-shadow: none;
  }

  .speech-bubble {
    position: absolute;
    top: 38px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 6;
    max-width: 78%;
    padding: 4px 10px;
    background: #ffffff;
    border: 2px solid var(--border);
    box-shadow: 2px 2px 0 var(--border);
    font-size: 0.8rem;
    font-weight: 700;
    text-align: center;
  }

  .pet-mover {
    position: absolute;
    bottom: 8px;
    transform: translateX(-50%);
    z-index: 4;
  }

  .pet-hitarea {
    position: relative;
    background: transparent;
    border: none;
    padding: 0;
    cursor: pointer;
    transform-origin: center bottom;
  }

  .pet-hitarea.anim-explore-out {
    animation: anim-explore-out 1.45s steps(8) forwards;
  }

  .pet-hitarea.anim-explore-in {
    animation: anim-explore-in 0.85s steps(6) forwards;
  }

  .action-prop {
    position: absolute;
    z-index: 7;
    pointer-events: none;
  }

  .prop-food {
    right: -18px;
    bottom: 22px;
    animation: prop-bob 0.45s steps(2) infinite;
  }

  .prop-ball {
    left: -20px;
    bottom: 6px;
    animation: prop-bounce 0.6s steps(4) infinite;
  }

  .camera-flash-overlay {
    position: absolute;
    inset: 0;
    z-index: 12;
    background: #ffffff;
    pointer-events: none;
    animation: camera-flash 260ms ease-out forwards;
  }

  .poop-row {
    position: absolute;
    bottom: 8px;
    right: 10px;
    z-index: 5;
    display: flex;
    gap: 6px;
  }

  .poop-btn {
    min-width: 38px;
    min-height: 38px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgba(255, 255, 255, 0.88);
    border: 2px solid var(--border);
    padding: 4px;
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
    gap: 7px;
    flex-shrink: 0;
  }

  .stat-card {
    padding: 6px 8px;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .stat-head {
    display: flex;
    align-items: center;
    gap: 5px;
    font-size: 0.82rem;
    font-weight: 700;
  }

  .stat-val {
    margin-left: auto;
    font-size: 0.7rem;
    color: var(--ink-muted);
  }

  .stat-track {
    width: 100%;
    height: 8px;
    background: #e5ddc8;
    border: 2px solid var(--border);
    overflow: hidden;
  }

  .stat-fill {
    height: 100%;
    transition: width 220ms steps(6);
  }

  .floating-sheet {
    position: absolute;
    left: 12px;
    right: 12px;
    bottom: 112px;
    z-index: 20;
    padding: 9px;
    display: flex;
    flex-direction: column;
    gap: 6px;
    box-shadow: 0 -4px 0 rgba(35, 25, 52, 0.16), 4px 4px 0 var(--border);
  }

  .drawer-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-weight: 700;
    font-size: 0.84rem;
  }

  .close-drawer {
    background: #ffffff;
    border: 2px solid var(--border);
    width: 34px;
    height: 34px;
    font-weight: 700;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .food-list {
    display: flex;
    gap: 6px;
    overflow-x: auto;
    padding-bottom: 4px;
  }

  .food-btn {
    position: relative;
    flex: 0 0 auto;
    flex-direction: column;
    padding: 6px 8px;
    min-width: 82px;
    gap: 3px;
  }

  .food-btn.is-fav {
    background: #fef9c3;
  }

  .fav-badge {
    position: absolute;
    top: 2px;
    right: 4px;
    font-size: 0.74rem;
    color: #d97706;
  }

  .food-name {
    font-size: 0.74rem;
    text-align: center;
  }

  .food-price {
    font-size: 0.64rem;
    color: #92400e;
  }

  .conv-prompt {
    margin: 0;
    font-size: 0.84rem;
    font-weight: 700;
    line-height: 1.25;
  }

  .conv-options {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 6px;
  }

  .conv-opt-btn {
    padding: 7px 5px;
    font-size: 0.75rem;
    line-height: 1.15;
    text-align: center;
  }

  .actions-dock {
    margin-top: auto;
    display: flex;
    flex-direction: column;
    gap: 6px;
    flex-shrink: 0;
  }

  .mode-switcher {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 6px;
  }

  .mode-tab {
    padding: 5px 8px;
    background: #f2e8cf;
    font-size: 0.8rem;
  }

  .mode-tab.is-active {
    background: var(--accent-gold);
    color: var(--ink);
  }

  .actions-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 7px;
  }

  .action-btn {
    position: relative;
    flex-direction: column;
    padding: 8px 4px;
    gap: 3px;
    font-size: 0.78rem;
  }

  .xp-pip {
    position: absolute;
    top: 2px;
    right: 3px;
    font-size: 0.56rem;
    padding: 1px 3px;
    background: #231934;
    color: #fde047;
    line-height: 1;
  }
</style>
