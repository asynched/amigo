<script lang="ts">
  import { SPECIES_LIST } from '../pixel/species';
  import type { SpeciesId } from '../pixel/types';
  import { game } from '../state/game.svelte';

  let renameDraft = $state(game.pet?.name ?? '');
  let confirmReset = $state(false);
  let fileInput = $state<HTMLInputElement | null>(null);

  $effect(() => {
    if (game.settingsOpen) {
      renameDraft = game.pet?.name ?? '';
      confirmReset = false;
    }
  });

  function saveName(e: Event) {
    e.preventDefault();
    game.renamePet(renameDraft);
  }

  function exportBackup() {
    const json = game.exportSaveJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `amigo-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    game.pushToast('Backup exportado!', 'success');
  }

  function handleFileChange(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    file.text().then((txt) => {
      const ok = game.importSaveJson(txt);
      if (ok) {
        renameDraft = game.pet?.name ?? '';
        game.settingsOpen = false;
      }
      input.value = '';
    });
  }

  function close() {
    confirmReset = false;
    game.settingsOpen = false;
  }
</script>

{#if game.settingsOpen}
  <div class="modal-backdrop" role="dialog" aria-modal="true" aria-label="Configurações">
    <div class="modal-card pixel-box">
      <div class="modal-header">
        <h2>Configurações</h2>
        <button type="button" class="pixel-btn close-btn" onclick={close} aria-label="Fechar">
          ✕
        </button>
      </div>

      <div class="scroll-area modal-body">
        {#if game.installPrompt}
          <button
            type="button"
            class="pixel-btn pixel-btn-primary full-btn"
            onclick={() => game.promptInstall()}
          >
            Instalar app na tela inicial
          </button>
        {/if}

        <div class="toggle-group">
          <button
            type="button"
            class={`pixel-btn full-btn ${game.settings.soundEnabled ? 'pixel-btn-mint' : ''}`}
            onclick={() => game.toggleSound()}
          >
            Som 8-bit: {game.settings.soundEnabled ? 'LIGADO' : 'MUDO'}
          </button>

          <button
            type="button"
            class={`pixel-btn full-btn ${game.settings.hapticsEnabled ? 'pixel-btn-mint' : ''}`}
            onclick={() => game.toggleHaptics()}
          >
            Vibração tátil: {game.settings.hapticsEnabled ? 'LIGADA' : 'DESLIGADA'}
          </button>
        </div>

        {#if game.pet}
          <form class="section-box pixel-box-soft" onsubmit={saveName}>
            <label for="rename-input">Renomear amigo</label>
            <div class="inline-row">
              <input
                id="rename-input"
                type="text"
                maxlength="14"
                bind:value={renameDraft}
                class="pixel-box text-input"
              />
              <button type="submit" class="pixel-btn pixel-btn-primary">Salvar</button>
            </div>
          </form>

          <div class="section-box pixel-box-soft">
            <span class="sec-title">Trocar espécie (mantém nível e itens)</span>
            <div class="species-switch">
              {#each SPECIES_LIST as sp (sp.id)}
                <button
                  type="button"
                  class={`pixel-btn sp-btn ${game.pet.species === sp.id ? 'pixel-btn-primary' : ''}`}
                  onclick={() => game.changeSpecies(sp.id as SpeciesId)}
                >
                  {sp.name}
                </button>
              {/each}
            </div>
          </div>
        {/if}

        <div class="section-box pixel-box-soft">
          <span class="sec-title">Backup local (JSON)</span>
          <div class="inline-row">
            <button type="button" class="pixel-btn pixel-btn-sky flex-1" onclick={exportBackup}>
              Exportar Save
            </button>
            <button
              type="button"
              class="pixel-btn pixel-btn-purple flex-1"
              onclick={() => fileInput?.click()}
            >
              Importar Save
            </button>
            <input
              bind:this={fileInput}
              type="file"
              accept="application/json,.json"
              onchange={handleFileChange}
              hidden
            />
          </div>
        </div>

        <div class="section-box pixel-box-soft">
          <span class="sec-title">Recomeçar do zero</span>
          {#if !confirmReset}
            <button
              type="button"
              class="pixel-btn pixel-btn-danger full-btn"
              onclick={() => (confirmReset = true)}
            >
              Resetar progresso
            </button>
          {:else}
            <div class="inline-row">
              <button
                type="button"
                class="pixel-btn pixel-btn-danger flex-1"
                onclick={() => {
                  confirmReset = false;
                  game.resetSave();
                }}
              >
                Confirmar Reset
              </button>
              <button
                type="button"
                class="pixel-btn flex-1"
                onclick={() => (confirmReset = false)}
              >
                Cancelar
              </button>
            </div>
          {/if}
        </div>
      </div>
    </div>
  </div>
{/if}

<style>
  .modal-backdrop {
    position: absolute;
    inset: 0;
    z-index: 50;
    background: rgba(18, 14, 28, 0.72);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 14px;
  }

  .modal-card {
    width: 100%;
    max-height: 90%;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    background: var(--bg-shell);
  }

  .modal-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 10px 12px;
    background: #231934;
    color: #fff7e6;
    border-bottom: 3px solid #140d21;
  }

  .modal-header h2 {
    margin: 0;
    font-size: 1.1rem;
  }

  .close-btn {
    padding: 4px 9px;
    color: var(--ink);
  }

  .modal-body {
    padding: 12px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .toggle-group {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .section-box {
    padding: 10px;
    display: flex;
    flex-direction: column;
    gap: 7px;
  }

  .section-box label,
  .sec-title {
    font-weight: 700;
    font-size: 0.88rem;
  }

  .inline-row {
    display: flex;
    gap: 8px;
  }

  .text-input {
    flex: 1;
    min-width: 0;
    padding: 7px 10px;
    font-weight: 700;
    outline: none;
  }

  .species-switch {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .sp-btn {
    padding: 5px 8px;
    font-size: 0.8rem;
  }

  .full-btn {
    width: 100%;
  }

  .flex-1 {
    flex: 1;
  }
</style>
