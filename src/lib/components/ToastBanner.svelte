<script lang="ts">
  import { game } from '../state/game.svelte';
</script>

{#if game.toasts.length > 0}
  <div class="toast-stack" aria-live="polite">
    {#each game.toasts as toast (toast.id)}
      <div class={`toast-item tone-${toast.tone}`}>
        {toast.text}
      </div>
    {/each}
  </div>
{/if}

<style>
  .toast-stack {
    position: absolute;
    top: calc(60px + var(--safe-top));
    left: 12px;
    right: 12px;
    z-index: 40;
    display: flex;
    flex-direction: column;
    gap: 6px;
    pointer-events: none;
  }

  .toast-item {
    padding: 7px 12px;
    border: 3px solid var(--border);
    box-shadow: 3px 3px 0 var(--border);
    font-weight: 700;
    font-size: 0.9rem;
    text-align: center;
    background: #ffffff;
  }

  .tone-success {
    background: #bbf7d0;
  }

  .tone-level {
    background: #fde047;
  }

  .tone-warn {
    background: #fecaca;
  }
</style>
