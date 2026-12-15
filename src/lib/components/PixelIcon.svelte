<script lang="ts">
  import { PIXEL_ICONS, type PixelIconId } from '../pixel/icons';
  import { gridToRects, ITEM_COLOR_MAP } from '../pixel/renderer';

  interface Props {
    name: PixelIconId;
    size?: number;
    label?: string;
  }

  let { name, size = 20, label }: Props = $props();

  let rects = $derived(gridToRects(PIXEL_ICONS[name], ITEM_COLOR_MAP));
</script>

<svg
  width={size}
  height={size}
  viewBox="0 0 12 12"
  shape-rendering="crispEdges"
  aria-hidden={label ? undefined : 'true'}
  aria-label={label}
  role={label ? 'img' : undefined}
  style="display: inline-block; flex-shrink: 0;"
>
  {#each rects as rect}
    <rect x={rect.x} y={rect.y} width={rect.w} height="1" fill={rect.color} />
  {/each}
</svg>
