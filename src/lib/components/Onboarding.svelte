<script lang="ts">
  import { getFoodById } from '../data/catalog';
  import { SPECIES_PERSONALITY } from '../data/personalities';
  import { SPECIES_LIST } from '../pixel/species';
  import type { SpeciesId } from '../pixel/types';
  import { game } from '../state/game.svelte';
  import { playSfx } from '../audio/sfx';
  import PetSprite from './PetSprite.svelte';
  import PixelIcon from './PixelIcon.svelte';

  const RANDOM_NAMES: Record<SpeciesId, string[]> = {
    dog: ['Pipoca', 'Biscoito', 'Paçoca', 'Toby', 'Rex'],
    cat: ['Mochi', 'Mingau', 'Luna', 'Neko', 'Frajola'],
    fox: ['Kitsune', 'Canela', 'Ruivo', 'Zorro', 'Brisa'],
    frog: ['Caco', 'Lótus', 'Pingo', 'Sapo-Zen', 'Bento'],
    bee: ['Mel', 'Zumbi', 'Pólen', 'Néctar', 'Bibi']
  };

  let selectedSpecies = $state<SpeciesId>('dog');
  let petName = $state('Pipoca');

  let currentDef = $derived(SPECIES_LIST.find((s) => s.id === selectedSpecies) ?? SPECIES_LIST[0]);
  let currentPersonality = $derived(SPECIES_PERSONALITY[selectedSpecies]);
  let currentFavFood = $derived(getFoodById(currentPersonality.favoriteFoodId));

  function selectSpecies(id: SpeciesId) {
    selectedSpecies = id;
    playSfx('click', game.settings.soundEnabled);
    const list = RANDOM_NAMES[id];
    petName = list[0];
  }

  function rollName() {
    playSfx('click', game.settings.soundEnabled);
    const list = RANDOM_NAMES[selectedSpecies];
    const others = list.filter((n) => n !== petName);
    petName = others[Math.floor(Math.random() * others.length)] ?? list[0];
  }

  function handleAdopt(e: Event) {
    e.preventDefault();
    game.adoptPet(selectedSpecies, petName);
  }
</script>

<div class="onboarding">
  <header class="ob-header">
    <div class="ob-badge">
      <PixelIcon name="heart" size={16} />
      <span>AMIGO v1.0</span>
    </div>
    <h1>Escolha seu companheiro</h1>
    <p>Cuide, vista roupas e brinque todos os dias.</p>
  </header>

  <div class="ob-preview pixel-box">
    <div class="ob-stage">
      <PetSprite
        species={selectedSpecies}
        paletteId={currentDef.defaultPaletteId}
        equipped={{ hat: null, face: null, body: null, extra: null }}
        size={120}
      />
    </div>
    <div class="ob-info">
      <h2>{currentDef.name}</h2>
      <p>{currentDef.tagline}</p>
      <div class="ob-traits">
        <span class="trait-chip">{currentPersonality.traitName}</span>
        <span class="fav-chip">★ Ama {currentFavFood.name}</span>
      </div>
    </div>
  </div>

  <div class="species-grid" role="radiogroup" aria-label="Espécie do companheiro">
    {#each SPECIES_LIST as sp (sp.id)}
      <button
        type="button"
        class={`species-card pixel-btn ${selectedSpecies === sp.id ? 'is-selected' : ''}`}
        onclick={() => selectSpecies(sp.id)}
        aria-checked={selectedSpecies === sp.id}
        role="radio"
      >
        <PetSprite
          species={sp.id}
          paletteId={sp.defaultPaletteId}
          equipped={{ hat: null, face: null, body: null, extra: null }}
          animateIdle={false}
          size={44}
        />
        <span>{sp.name}</span>
      </button>
    {/each}
  </div>

  <form class="ob-form" onsubmit={handleAdopt}>
    <label class="name-label" for="pet-name-input">Nome do seu amigo</label>
    <div class="name-row">
      <input
        id="pet-name-input"
        type="text"
        maxlength="14"
        bind:value={petName}
        placeholder="Digite um nome..."
        class="name-input pixel-box"
      />
      <button type="button" class="pixel-btn pixel-btn-sky" onclick={rollName} title="Sortear nome" aria-label="Sortear nome">
        <PixelIcon name="dice" size={20} />
      </button>
    </div>

    <button type="submit" class="pixel-btn pixel-btn-primary adopt-btn">
      <PixelIcon name="star" size={18} />
      <span>Adotar {petName.trim() || currentDef.name}</span>
    </button>
  </form>
</div>

<style>
  .onboarding {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 16px 14px 18px;
    overflow-y: auto;
    background: linear-gradient(180deg, #fff7e6 0%, #f5e9ff 100%);
  }

  .ob-header {
    text-align: center;
  }

  .ob-badge {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 3px 10px;
    background: #231934;
    color: #fde047;
    font-family: var(--font-num);
    font-size: 0.72rem;
    margin-bottom: 6px;
  }

  .ob-header h1 {
    margin: 0;
    font-size: 1.45rem;
    line-height: 1.1;
  }

  .ob-header p {
    margin: 4px 0 0;
    font-size: 0.92rem;
    color: var(--ink-muted);
  }

  .ob-preview {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 14px;
    background: linear-gradient(180deg, #e0f2fe 0%, #fef3c7 100%);
  }

  .ob-stage {
    flex-shrink: 0;
    animation: pet-bounce 1.8s steps(4) infinite;
  }

  .ob-info h2 {
    margin: 0 0 4px;
    font-size: 1.2rem;
  }

  .ob-info p {
    margin: 0;
    font-size: 0.9rem;
    color: var(--ink-muted);
    line-height: 1.25;
  }

  .ob-traits {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
    margin-top: 6px;
  }

  .trait-chip,
  .fav-chip {
    font-size: 0.72rem;
    font-weight: 700;
    padding: 2px 6px;
    border: 2px solid var(--border);
  }

  .trait-chip {
    background: #e9d5ff;
  }

  .fav-chip {
    background: #fef9c3;
  }

  .species-grid {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 5px;
  }

  .species-card {
    flex-direction: column;
    padding: 6px 2px;
    gap: 3px;
    font-size: 0.68rem;
    background: #ffffff;
    overflow: hidden;
  }

  .species-card span {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 100%;
  }

  .species-card.is-selected {
    background: #fde047;
    transform: translateY(-2px);
  }

  .ob-form {
    margin-top: auto;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .name-label {
    font-weight: 700;
    font-size: 0.92rem;
  }

  .name-row {
    display: flex;
    gap: 8px;
  }

  .name-input {
    flex: 1;
    min-width: 0;
    padding: 9px 12px;
    font-size: 1rem;
    font-weight: 700;
    outline: none;
  }

  .name-input:focus {
    background: #fef9c3;
  }

  .adopt-btn {
    width: 100%;
    padding: 12px;
    font-size: 1.05rem;
    margin-top: 4px;
  }
</style>
