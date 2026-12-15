<script lang="ts">
  import { onMount } from 'svelte';
  import '../app.css';
  import { game, type BeforeInstallPromptEvent } from '$lib/state/game.svelte';

  let { children } = $props();

  onMount(() => {
    game.tick();

    const interval = setInterval(() => {
      game.tick();
    }, 5000);

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        game.tick();
      }
    };

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      game.installPrompt = e as BeforeInstallPromptEvent;
    };

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
    };
  });
</script>

<div class="phone-viewport">
  <main class="phone-shell">
    {@render children()}
  </main>
</div>
