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
      <rect x="15" y="13" width="2" height="2" fill="#fde047" />
      <rect x="24" y="15" width="1" height="1" fill="#ffffff" />
      <rect x="22" y="12" width="1" height="1" fill="#ffffff" />
    {:else}
      <rect x="14" y="13" width="6" height="3" fill="#ffffff" />
      <rect x="22" y="17" width="5" height="2" fill="#ffffff" />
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
      <rect x="73" y="26" width="16" height="14" fill="rgba(253, 224, 71, 0.16)" />
    {/if}

    <!-- Floor & Rug -->
    <rect x="0" y="44" width="96" height="20" fill={isSleeping ? '#4a3a35' : scene.floorColor} />
    <rect x="20" y="48" width="56" height="11" fill={isSleeping ? '#5c2b47' : '#ff9ebb'} />
    <rect x="22" y="50" width="52" height="7" fill={isSleeping ? '#7a3b5c' : '#ffc2d4'} />
  {:else if scene.id === 'jardim-sol'}
    <!-- Sun or Moon -->
    {#if isSleeping}
      <rect x="74" y="7" width="8" height="8" fill="#fef08a" />
      <rect x="16" y="10" width="2" height="2" fill="#ffffff" />
      <rect x="34" y="14" width="1" height="1" fill="#ffffff" />
      <rect x="52" y="8" width="2" height="2" fill="#fde047" />
    {:else}
      <rect x="73" y="6" width="10" height="10" fill="#fde047" />
      <rect x="12" y="11" width="14" height="4" fill="#ffffff" />
      <rect x="15" y="9" width="8" height="2" fill="#ffffff" />
      <rect x="44" y="14" width="12" height="3" fill="#ffffff" />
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
      <rect x="20" y="9" width="2" height="2" fill="#ffffff" />
      <rect x="48" y="12" width="1" height="1" fill="#ffffff" />
    {:else}
      <rect x="70" y="6" width="10" height="10" fill="#fde047" />
      <rect x="14" y="10" width="16" height="4" fill="#ffffff" />
    {/if}
    <!-- Ocean -->
    <rect x="0" y="30" width="96" height="14" fill={isSleeping ? '#1e3a8a' : '#0284c7'} />
    <rect x="8" y="34" width="14" height="2" fill="#7dd3fc" />
    <rect x="56" y="37" width="18" height="2" fill="#7dd3fc" />
    <!-- Sand -->
    <rect x="0" y="44" width="96" height="20" fill={isSleeping ? '#856e4d' : scene.floorColor} />
    <!-- Palm tree on left -->
    <rect x="8" y="22" width="4" height="24" fill={isSleeping ? '#5c3c24' : '#92400e'} />
    <rect x="2" y="18" width="16" height="4" fill={isSleeping ? '#14532d' : '#22c55e'} />
    <rect x="4" y="15" width="12" height="3" fill={isSleeping ? '#166534' : '#4ade80'} />
  {:else if scene.id === 'fliperama'}
    <!-- Neon strips -->
    <rect x="0" y="6" width="96" height="2" fill="#f472b6" />
    <rect x="0" y="10" width="96" height="1" fill="#22d3ee" />
    <!-- Arcade cabinets -->
    <rect x="8" y="18" width="16" height="26" fill="#1e1b4b" />
    <rect x="10" y="21" width="12" height="8" fill="#22d3ee" />
    <rect x="10" y="32" width="12" height="2" fill="#f472b6" />
    <rect x="72" y="18" width="16" height="26" fill="#1e1b4b" />
    <rect x="74" y="21" width="12" height="8" fill="#fde047" />
    <rect x="74" y="32" width="12" height="2" fill="#4ade80" />
    <!-- Checkered carpet -->
    <rect x="0" y="44" width="96" height="20" fill={isSleeping ? '#24143b' : scene.floorColor} />
    {#each [0, 16, 32, 48, 64, 80] as cx}
      <rect x={cx} y="44" width="8" height="10" fill={isSleeping ? '#361f57' : '#6d28d9'} />
      <rect x={cx + 8} y="54" width="8" height="10" fill={isSleeping ? '#361f57' : '#6d28d9'} />
    {/each}
  {:else}
    <!-- Espaco retro -->
    {#each [[10,8],[24,18],[40,6],[58,15],[82,10],[18,32],[72,28],[46,24]] as [sx, sy]}
      <rect x={sx} y={sy} width="2" height="2" fill="#ffffff" />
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
</style>
