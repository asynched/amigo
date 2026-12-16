<script lang="ts">
  import { getSceneById } from '../data/catalog';

  interface Props {
    sceneId: string;
    isSleeping?: boolean;
  }

  let { sceneId, isSleeping = false }: Props = $props();

  let scene = $derived(getSceneById(sceneId));
  let sky = $derived(isSleeping ? scene.nightBg : scene.dayBg);
</script>

<svg
  viewBox="0 0 96 64"
  preserveAspectRatio="xMidYMid slice"
  shape-rendering="crispEdges"
  class="scene-svg"
  aria-hidden="true"
>
  <!-- Sky / Wall -->
  <rect x="0" y="0" width="96" height="44" fill={sky} />

  {#if scene.id === 'quarto-cozy'}
    <!-- Wall trim -->
    <rect x="0" y="40" width="96" height="4" fill={isSleeping ? '#322959' : '#e6ccb2'} />
    <!-- Window -->
    <rect x="10" y="8" width="22" height="18" fill="#231934" />
    <rect x="12" y="10" width="18" height="14" fill={isSleeping ? '#0f172a' : '#7dd3fc'} />
    {#if isSleeping}
      <rect class="twinkle" x="15" y="13" width="2" height="2" fill="#fde047" />
      <rect class="twinkle-slow" x="24" y="15" width="1" height="1" fill="#ffffff" />
      <rect class="twinkle" x="22" y="12" width="1" height="1" fill="#ffffff" />
    {:else}
      <g class="cloud-drift">
        <rect x="14" y="13" width="6" height="3" fill="#ffffff" />
        <rect x="22" y="17" width="5" height="2" fill="#ffffff" />
      </g>
    {/if}
    <!-- Window cross -->
    <rect x="20" y="10" width="2" height="14" fill="#231934" />
    <rect x="12" y="16" width="18" height="2" fill="#231934" />

    <!-- Picture frame -->
    <rect x="64" y="10" width="16" height="12" fill="#231934" />
    <rect x="66" y="12" width="12" height="8" fill="#fef3c7" />
    <rect x="70" y="14" width="4" height="4" fill="#ff7d9e" />

    <!-- Cozy lamp -->
    <rect x="78" y="34" width="6" height="6" fill="#231934" />
    <rect x="77" y="28" width="8" height="6" fill={isSleeping ? '#f59e0b' : '#fde68a'} />
    {#if isSleeping}
      <rect class="lamp-glow" x="73" y="26" width="16" height="14" fill="rgba(253, 224, 71, 0.18)" />
    {/if}

    <!-- Floor & Rug -->
    <rect x="0" y="44" width="96" height="20" fill={isSleeping ? '#4a3a35' : scene.floorColor} />
    <rect x="20" y="48" width="56" height="11" fill={isSleeping ? '#5c2b47' : '#ff9ebb'} />
    <rect x="22" y="50" width="52" height="7" fill={isSleeping ? '#7a3b5c' : '#ffc2d4'} />
  {:else if scene.id === 'jardim-sol'}
    {#if isSleeping}
      <rect x="74" y="7" width="8" height="8" fill="#fef08a" />
      <rect class="twinkle" x="16" y="10" width="2" height="2" fill="#ffffff" />
      <rect class="twinkle-slow" x="34" y="14" width="1" height="1" fill="#ffffff" />
      <rect class="twinkle" x="52" y="8" width="2" height="2" fill="#fde047" />
    {:else}
      <rect x="73" y="6" width="10" height="10" fill="#fde047" />
      <g class="cloud-drift">
        <rect x="12" y="11" width="14" height="4" fill="#ffffff" />
        <rect x="15" y="9" width="8" height="2" fill="#ffffff" />
        <rect x="44" y="14" width="12" height="3" fill="#ffffff" />
      </g>
    {/if}
    <!-- Distant hills -->
    <rect x="0" y="34" width="96" height="10" fill={isSleeping ? '#1e4d3b' : '#4ade80'} />
    <!-- Fence -->
    {#each [4, 16, 28, 40, 52, 64, 76, 88] as fx}
      <rect x={fx} y="31" width="5" height="13" fill={isSleeping ? '#645c73' : '#fef3c7'} />
    {/each}
    <rect x="0" y="35" width="96" height="2" fill={isSleeping ? '#4c445c' : '#e7cfa3'} />
    <!-- Grass floor & flowers -->
    <rect x="0" y="44" width="96" height="20" fill={isSleeping ? '#14532d' : scene.floorColor} />
    <rect x="12" y="50" width="3" height="3" fill="#fde047" />
    <rect x="80" y="53" width="3" height="3" fill="#ff7d9e" />
    <rect x="24" y="57" width="3" height="3" fill="#ffffff" />
  {:else if scene.id === 'praia-pixel'}
    {#if isSleeping}
      <rect x="72" y="7" width="8" height="8" fill="#fef08a" />
      <rect class="twinkle" x="20" y="9" width="2" height="2" fill="#ffffff" />
      <rect class="twinkle-slow" x="48" y="12" width="1" height="1" fill="#ffffff" />
    {:else}
      <rect x="70" y="6" width="10" height="10" fill="#fde047" />
      <g class="cloud-drift">
        <rect x="14" y="10" width="16" height="4" fill="#ffffff" />
      </g>
    {/if}
    <!-- Ocean -->
    <rect x="0" y="30" width="96" height="14" fill={isSleeping ? '#1e3a8a' : '#0284c7'} />
    <g class="wave-shift">
      <rect x="8" y="34" width="14" height="2" fill="#7dd3fc" />
      <rect x="56" y="37" width="18" height="2" fill="#7dd3fc" />
      <rect x="34" y="32" width="10" height="2" fill="#bae6fd" />
    </g>
    <!-- Sand -->
    <rect x="0" y="44" width="96" height="20" fill={isSleeping ? '#856e4d' : scene.floorColor} />
    <!-- Palm tree on left -->
    <rect x="8" y="22" width="4" height="24" fill={isSleeping ? '#5c3c24' : '#92400e'} />
    <rect x="2" y="18" width="16" height="4" fill={isSleeping ? '#14532d' : '#22c55e'} />
    <rect x="4" y="15" width="12" height="3" fill={isSleeping ? '#166534' : '#4ade80'} />
  {:else if scene.id === 'fliperama'}
    <!-- Neon strips -->
    <rect class="neon-pulse" x="0" y="6" width="96" height="2" fill="#f472b6" />
    <rect class="neon-pulse-alt" x="0" y="10" width="96" height="1" fill="#22d3ee" />
    <!-- Arcade cabinets -->
    <rect x="8" y="18" width="16" height="26" fill="#1e1b4b" />
    <rect class="neon-pulse-alt" x="10" y="21" width="12" height="8" fill="#22d3ee" />
    <rect x="10" y="32" width="12" height="2" fill="#f472b6" />
    <rect x="72" y="18" width="16" height="26" fill="#1e1b4b" />
    <rect class="neon-pulse" x="74" y="21" width="12" height="8" fill="#fde047" />
    <rect x="74" y="32" width="12" height="2" fill="#4ade80" />
    <!-- Checkered carpet -->
    <rect x="0" y="44" width="96" height="20" fill={isSleeping ? '#24143b' : scene.floorColor} />
    {#each [0, 16, 32, 48, 64, 80] as cx}
      <rect x={cx} y="44" width="8" height="10" fill={isSleeping ? '#361f57' : '#6d28d9'} />
      <rect x={cx + 8} y="54" width="8" height="10" fill={isSleeping ? '#361f57' : '#6d28d9'} />
    {/each}
  {:else if scene.id === 'cafeteria-cozy'}
    <!-- Warm cafe wall & shelf -->
    <rect x="0" y="38" width="96" height="6" fill={isSleeping ? '#3e2723' : '#d97706'} />
    <!-- Menu board -->
    <rect x="6" y="8" width="22" height="16" fill="#231934" />
    <rect x="8" y="10" width="18" height="12" fill="#3b2f2f" />
    <rect x="10" y="12" width="10" height="2" fill="#fde68a" />
    <rect x="10" y="16" width="14" height="2" fill="#fca5a5" />
    <rect x="10" y="19" width="8" height="2" fill="#86efac" />
    <!-- Window -->
    <rect x="34" y="8" width="26" height="18" fill="#231934" />
    <rect x="36" y="10" width="22" height="14" fill={isSleeping ? '#1e293b' : '#bae6fd'} />
    {#if isSleeping}
      <rect class="twinkle" x="42" y="14" width="2" height="2" fill="#fde047" />
    {/if}
    <!-- Espresso counter -->
    <rect x="66" y="26" width="24" height="18" fill={isSleeping ? '#451a03' : '#92400e'} />
    <rect x="64" y="24" width="28" height="3" fill="#fef3c7" />
    <!-- Coffee machine + mug -->
    <rect x="74" y="15" width="10" height="9" fill="#475569" />
    <rect x="76" y="17" width="6" height="4" fill="#cbd5e1" />
    <rect x="68" y="20" width="4" height="4" fill="#ffffff" />
    <!-- Rising coffee steam -->
    <g class="steam-rise">
      <rect x="69" y="15" width="1" height="2" fill="#ffffff" />
      <rect x="71" y="13" width="1" height="2" fill="#ffffff" />
    </g>
    <!-- Warm checkered floor -->
    <rect x="0" y="44" width="96" height="20" fill={isSleeping ? '#3f2212' : scene.floorColor} />
    {#each [0, 16, 32, 48, 64, 80] as cx}
      <rect x={cx} y="44" width="8" height="10" fill={isSleeping ? '#57311a' : '#d97706'} />
      <rect x={cx + 8} y="54" width="8" height="10" fill={isSleeping ? '#57311a' : '#d97706'} />
    {/each}
  {:else if scene.id === 'floresta-magica'}
    <!-- Canopy trees -->
    <rect x="0" y="0" width="14" height="44" fill={isSleeping ? '#082019' : '#14532d'} />
    <rect x="82" y="0" width="14" height="44" fill={isSleeping ? '#082019' : '#14532d'} />
    <rect x="22" y="12" width="10" height="32" fill={isSleeping ? '#0f2f24' : '#166534'} />
    <rect x="64" y="10" width="10" height="34" fill={isSleeping ? '#0f2f24' : '#166534'} />
    <!-- Glowing mushrooms -->
    <rect x="14" y="38" width="4" height="6" fill="#fef3c7" />
    <rect x="11" y="33" width="10" height="5" fill="#f472b6" />
    <rect x="14" y="35" width="2" height="2" fill="#ffffff" />
    <rect x="76" y="39" width="4" height="5" fill="#fef3c7" />
    <rect x="74" y="35" width="8" height="4" fill="#38bdf8" />
    <!-- Fireflies -->
    <g class="firefly-float">
      <rect x="28" y="20" width="2" height="2" fill="#fde047" />
      <rect x="54" y="16" width="2" height="2" fill="#bef264" />
      <rect x="42" y="29" width="2" height="2" fill="#fde047" />
      <rect x="70" y="24" width="2" height="2" fill="#bef264" />
    </g>
    <!-- Moss floor -->
    <rect x="0" y="44" width="96" height="20" fill={isSleeping ? '#064e3b' : scene.floorColor} />
    <rect x="18" y="51" width="6" height="2" fill="#4ade80" />
    <rect x="68" y="55" width="8" height="2" fill="#4ade80" />
  {:else if scene.id === 'montanha-neve'}
    <!-- Moon / Sun -->
    {#if isSleeping}
      <rect x="76" y="7" width="7" height="7" fill="#fef08a" />
      <rect class="twinkle" x="18" y="9" width="2" height="2" fill="#ffffff" />
      <rect class="twinkle-slow" x="50" y="7" width="1" height="1" fill="#ffffff" />
    {:else}
      <rect x="74" y="7" width="8" height="8" fill="#fde047" />
    {/if}
    <!-- Snowy mountains -->
    <rect x="8" y="24" width="32" height="20" fill={isSleeping ? '#334155' : '#64748b'} />
    <rect x="14" y="18" width="20" height="8" fill="#ffffff" />
    <rect x="44" y="20" width="38" height="24" fill={isSleeping ? '#1e293b' : '#475569'} />
    <rect x="52" y="14" width="22" height="8" fill="#ffffff" />
    <!-- Pine trees -->
    <rect x="4" y="34" width="4" height="10" fill="#78350f" />
    <rect x="1" y="27" width="10" height="8" fill={isSleeping ? '#14532d' : '#16a34a'} />
    <rect x="86" y="34" width="4" height="10" fill="#78350f" />
    <rect x="83" y="27" width="10" height="8" fill={isSleeping ? '#14532d' : '#16a34a'} />
    <!-- Snowfall -->
    <g class="snow-fall">
      <rect x="16" y="10" width="2" height="2" fill="#ffffff" />
      <rect x="38" y="16" width="2" height="2" fill="#ffffff" />
      <rect x="62" y="8" width="2" height="2" fill="#ffffff" />
      <rect x="82" y="18" width="2" height="2" fill="#ffffff" />
      <rect x="28" y="28" width="2" height="2" fill="#ffffff" />
      <rect x="54" y="26" width="2" height="2" fill="#ffffff" />
    </g>
    <!-- Snowy ground -->
    <rect x="0" y="44" width="96" height="20" fill={isSleeping ? '#cbd5e1' : scene.floorColor} />
    <rect x="0" y="44" width="96" height="3" fill="#e2e8f0" />
  {:else}
    <!-- Espaco retro -->
    {#each [[10,8],[24,18],[40,6],[58,15],[82,10],[18,32],[72,28],[46,24]] as [sx, sy], i}
      <rect
        class={i % 2 === 0 ? 'twinkle' : 'twinkle-slow'}
        x={sx}
        y={sy}
        width="2"
        height="2"
        fill="#ffffff"
      />
    {/each}
    <!-- Ringed pixel planet -->
    <rect x="68" y="10" width="12" height="12" fill="#c084fc" />
    <rect x="64" y="15" width="20" height="2" fill="#fde047" />
    <!-- Space station deck -->
    <rect x="0" y="44" width="96" height="20" fill={isSleeping ? '#334155' : scene.floorColor} />
    <rect x="0" y="44" width="96" height="3" fill="#94a3b8" />
    <rect x="12" y="52" width="20" height="4" fill="#475569" />
    <rect x="64" y="52" width="20" height="4" fill="#475569" />
  {/if}

  {#if isSleeping}
    <rect x="0" y="0" width="96" height="64" fill="rgba(12, 8, 28, 0.34)" />
  {/if}
</svg>

<style>
  .scene-svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    display: block;
  }

  .twinkle {
    animation: scene-twinkle 1.8s steps(2) infinite;
  }

  .twinkle-slow {
    animation: scene-twinkle 2.6s steps(2) infinite reverse;
  }

  .cloud-drift {
    animation: scene-drift 9s steps(12) infinite alternate;
  }

  .wave-shift {
    animation: scene-wave 3.2s steps(4) infinite alternate;
  }

  .neon-pulse {
    animation: scene-neon 1.6s steps(2) infinite;
  }

  .neon-pulse-alt {
    animation: scene-neon 1.6s steps(2) infinite reverse;
  }

  .lamp-glow {
    animation: scene-twinkle 2.4s steps(2) infinite;
  }

  .steam-rise {
    animation: scene-steam 2.2s steps(4) infinite;
  }

  .firefly-float {
    animation: scene-firefly 3s steps(4) infinite alternate;
  }

  .snow-fall {
    animation: scene-snow 3.6s steps(6) infinite;
  }

  @keyframes scene-twinkle {
    0%,
    100% {
      opacity: 1;
    }
    50% {
      opacity: 0.35;
    }
  }

  @keyframes scene-drift {
    0% {
      transform: translateX(0);
    }
    100% {
      transform: translateX(4px);
    }
  }

  @keyframes scene-wave {
    0% {
      transform: translateX(-2px);
    }
    100% {
      transform: translateX(3px);
    }
  }

  @keyframes scene-neon {
    0%,
    100% {
      opacity: 1;
    }
    50% {
      opacity: 0.55;
    }
  }

  @keyframes scene-steam {
    0% {
      opacity: 0.85;
      transform: translateY(1px);
    }
    100% {
      opacity: 0;
      transform: translateY(-4px);
    }
  }

  @keyframes scene-firefly {
    0% {
      opacity: 0.95;
      transform: translate(0, 0);
    }
    100% {
      opacity: 0.4;
      transform: translate(2px, -2px);
    }
  }

  @keyframes scene-snow {
    0% {
      opacity: 0.9;
      transform: translateY(-4px);
    }
    100% {
      opacity: 0.3;
      transform: translateY(10px);
    }
  }
</style>
