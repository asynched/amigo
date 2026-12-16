<script lang="ts">
  import { getPaletteById, getWardrobeItemById } from '../data/catalog';
  import { gridToRects, ITEM_COLOR_MAP, paletteToColorMap } from '../pixel/renderer';
  import { SPECIES } from '../pixel/species';
  import type {
    AnimationClip,
    AnimationState,
    PetExpression,
    SpeciesId,
    SpriteFrame,
    WardrobeSlot
  } from '../pixel/types';
  import type { EquippedLoadout } from '../state/simulation';

  interface Props {
    species: SpeciesId;
    paletteId: string;
    equipped: EquippedLoadout;
    animation?: AnimationState;
    expression?: PetExpression;
    size?: number;
    animateIdle?: boolean;
    flipX?: boolean;
  }

  let {
    species,
    paletteId,
    equipped,
    animation,
    expression,
    size = 128,
    animateIdle = true,
    flipX = false
  }: Props = $props();

  let frameIndex = $state(0);

  let speciesDef = $derived(SPECIES[species]);

  function expressionToAnim(expr: PetExpression): AnimationState {
    if (expr === 'idle1' || expr === 'idle2') return 'idle';
    return expr;
  }

  let resolvedClip = $derived.by<AnimationClip>(() => {
    if (animation) {
      return speciesDef.animations[animation] ?? speciesDef.animations.idle;
    }
    if (expression) {
      if (!animateIdle) {
        return {
          fps: 1,
          loop: false,
          frames: [{ grid: speciesDef.frames[expression], offset: [0, 0], shadowW: 12 }]
        };
      }
      return speciesDef.animations[expressionToAnim(expression)] ?? speciesDef.animations.idle;
    }
    return speciesDef.animations.idle;
  });

  let shouldAnimate = $derived.by(() => {
    if (resolvedClip.frames.length <= 1) return false;
    if (!animation && !animateIdle) return false;
    return true;
  });

  $effect(() => {
    const clip = resolvedClip;
    const active = shouldAnimate;
    const _sp = species;
    void _sp;
    frameIndex = 0;

    if (!active || typeof window === 'undefined') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    const intervalMs = Math.max(70, Math.round(1000 / Math.max(0.5, clip.fps)));
    const timer = setInterval(() => {
      if (clip.loop) {
        frameIndex = (frameIndex + 1) % clip.frames.length;
      } else if (frameIndex < clip.frames.length - 1) {
        frameIndex += 1;
      }
    }, intervalMs);

    return () => clearInterval(timer);
  });

  let activeFrame = $derived<SpriteFrame>(
    resolvedClip.frames[frameIndex % resolvedClip.frames.length] ?? resolvedClip.frames[0]
  );

  let paletteMap = $derived(paletteToColorMap(getPaletteById(paletteId).colors));
  let bodyRects = $derived(gridToRects(activeFrame.grid, paletteMap));

  let baseOffsetX = $derived(activeFrame.offset?.[0] ?? 0);
  let baseOffsetY = $derived(activeFrame.offset?.[1] ?? 0);
  let shadowW = $derived(activeFrame.shadowW ?? 12);
  let shadowX = $derived(Math.round(12 - shadowW / 2));

  function slotTransform(slot: WardrobeSlot): string {
    const anchor = speciesDef.anchors[slot];
    const slotOff = activeFrame.slotOffsets?.[slot];
    const dx = anchor[0] + (slotOff ? slotOff[0] : baseOffsetX);
    const dy = anchor[1] + (slotOff ? slotOff[1] : baseOffsetY);
    return `translate(${dx}, ${dy})`;
  }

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
  style={`display: block; overflow: visible; ${flipX ? 'transform: scaleX(-1);' : ''}`}
>
  <!-- Dynamic pixel shadow beneath the pet -->
  <rect x={shadowX} y="22" width={shadowW} height="1" fill="rgba(35, 25, 52, 0.24)" />

  <!-- Extra behind/side accessory -->
  {#if extraItem}
    <g transform={slotTransform('extra')}>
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
    <g transform={slotTransform('body')}>
      {#each bodyWearRects as r}
        <rect x={r.x} y={r.y} width={r.w} height="1" fill={r.color} />
      {/each}
    </g>
  {/if}

  <!-- Face / glasses layer -->
  {#if faceItem}
    <g transform={slotTransform('face')}>
      {#each faceRects as r}
        <rect x={r.x} y={r.y} width={r.w} height="1" fill={r.color} />
      {/each}
    </g>
  {/if}

  <!-- Hat layer -->
  {#if hatItem}
    <g transform={slotTransform('hat')}>
      {#each hatRects as r}
        <rect x={r.x} y={r.y} width={r.w} height="1" fill={r.color} />
      {/each}
    </g>
  {/if}
</svg>
