import type { PaletteColors, PixelGrid, PixelRect } from './types';

export const PET_TOKENS = new Set(['.', 'o', '1', '2', '3', '4', 'e', 'w', 'b']);

export function paletteToColorMap(palette: PaletteColors): Record<string, string> {
  return {
    o: palette.outline,
    '1': palette.primary,
    '2': palette.secondary,
    '3': palette.highlight,
    '4': palette.accent,
    e: palette.eye,
    w: palette.white,
    b: palette.blush
  };
}

/**
 * Fixed high-contrast GBC-inspired colors for wardrobe overlays and mini icons.
 */
export const ITEM_COLOR_MAP: Record<string, string> = {
  o: '#1f162e', // dark outline
  w: '#ffffff', // pure white
  k: '#2a2238', // charcoal / dark gray
  s: '#94a3b8', // silver / light gray
  r: '#ef4444', // bright red
  d: '#b91c1c', // dark red
  p: '#f472b6', // pink
  m: '#db2777', // magenta
  y: '#fde047', // yellow
  g: '#f59e0b', // gold / amber
  b: '#38bdf8', // sky blue
  n: '#1d4ed8', // navy / royal blue
  v: '#a855f7', // violet / purple
  u: '#6d28d9', // deep purple
  l: '#4ade80', // lime green
  f: '#16a34a', // forest green
  c: '#fb923c', // orange
  t: '#b45309', // tan / wood brown
  h: '#fde68a', // cream / skin
  z: '#67e8f9'  // cyan / lens glint
};

/**
 * Converts a PixelGrid into horizontally merged SVG rectangles for crisp, minimal DOM rendering.
 */
export function gridToRects(grid: PixelGrid, colorMap: Record<string, string>): PixelRect[] {
  const rects: PixelRect[] = [];

  for (let y = 0; y < grid.length; y++) {
    const row = grid[y];
    let x = 0;
    while (x < row.length) {
      const token = row[x];
      const color = token === '.' ? undefined : colorMap[token];
      if (!color) {
        x++;
        continue;
      }

      let w = 1;
      while (x + w < row.length && row[x + w] === token) {
        w++;
      }

      rects.push({ x, y, w, color });
      x += w;
    }
  }

  return rects;
}
