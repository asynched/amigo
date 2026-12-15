<script lang="ts">
  import { onMount } from 'svelte';
  import { getPaletteById, getWardrobeItemById } from '../data/catalog';
  import { gridToRects, ITEM_COLOR_MAP, paletteToColorMap } from '../pixel/renderer';
  import { SPECIES } from '../pixel/species';
  import type { PetExpression, SpeciesId } from '../pixel/types';
  import type { EquippedLoadout } from '../state/simulation';

  interface Props {
    species: SpeciesId;
    paletteId: string;
    equipped: EquippedLoadout;
    expression?: PetExpression;
    size?: number;
    animateIdle?: boolean;
  }

  let {
    species,
    paletteId,
    equipped,
    expression,
    size = 128,
    animateIdle = true
  }: Props = $props();

  let idleToggle = $state(false);

  onMount(() => {
    if (!animateIdle) return;
    const timer = setInterval(() => {
      idleToggle = !idleToggle;
    }, 620);
    return () => clearInterval(timer);
  });

  let speciesDef = $derived(SPECIES[species]);
  let activeExpr = $derived<PetExpression>(
    expression ?? (animateIdle && idleToggle ? 'idle2' : 'idle1')
  );

  let paletteMap = $derived(paletteToColorMap(getPaletteById(paletteId).colors));
  let bodyRects = $derived(gridToRects(speciesDef.frames[activeExpr], paletteMap));

  // Subtle vertical offset when idle2 or happy/sleep so worn items follow the pet naturally
  let exprOffsetY = $derived(
    activeExpr === 'idle2' ? 1 : activeExpr === 'happy' ? -1 : activeExpr === 'sleep' ? 1 : 0
  );

  let hatItem = $derived(getWardrobeItemById(equipped.hat));
  let faceItem = $derived(getWardrobeItemById(equipped.face));
  let bodyItem = $derived(getWardrobeItemById(equipped.body));
  let extraItem = $derived(getWardrobeItemById(equipped.extra));

  let hatRects = $derived(hatItem ? gridToRects(hatItem.grid, ITEM_COLOR_MAP) : []);
  let faceRects = $derived(faceItem ? gridToRects(faceItem.grid, ITEM_COLOR_MAP) : []);
  let bodyWearRects = $derived(bodyItem ? gridToRects(bodyItem.grid, ITEM_COLOR_MAP) : []);
  let extraRects = $derived(extraItem ? gridToRects(extraItem.grid, ITEM_COLOR_MAP) : []);
</script>

<svg
  width={size}
  height={size}
  viewBox="0 0 24 24"
  shape-rendering="crispEdges"
  role="img"
  aria-label={speciesDef.name}
  style="display: block; overflow: visible;"
>
  <!-- Soft pixel shadow beneath the pet -->
  <rect x="6" y="22" width="12" height="1" fill="rgba(35, 25, 52, 0.22)" />

  <!-- Extra behind/side accessory -->
  {#if extraItem}
    <g
      transform={`translate(${speciesDef.anchors.extra[0]}, ${speciesDef.anchors.extra[1] + exprOffsetY})`}
    >
      {#each extraRects as r}
        <rect x={r.x} y={r.y} width={r.w} height="1" fill={r.color} />
      {/each}
    </g>
  {/if}

  <!-- Base pet sprite -->
  <g>
    {#each bodyRects as r}
      <rect x={r.x} y={r.y} width={r.w} height="1" fill={r.color} />
    {/each}
  </g>

  <!-- Body clothing layer -->
  {#if bodyItem}
    <g
      transform={`translate(${speciesDef.anchors.body[0]}, ${speciesDef.anchors.body[1] + exprOffsetY})`}
    >
      {#each bodyWearRects as r}
        <rect x={r.x} y={r.y} width={r.w} height="1" fill={r.color} />
      {/each}
    </g>
  {/if}

  <!-- Face / glasses layer -->
  {#if faceItem}
    <g
      transform={`translate(${speciesDef.anchors.face[0]}, ${speciesDef.anchors.face[1] + exprOffsetY})`}
    >
      {#each faceRects as r}
        <rect x={r.x} y={r.y} width={r.w} height="1" fill={r.color} />
      {/each}
    </g>
  {/if}

  <!-- Hat layer -->
  {#if hatItem}
    <g
      transform={`translate(${speciesDef.anchors.hat[0]}, ${speciesDef.anchors.hat[1] + exprOffsetY})`}
    >
      {#each hatRects as r}
        <rect x={r.x} y={r.y} width={r.w} height="1" fill={r.color} />
      {/each}
    </g>
  {/if}
</svg>
