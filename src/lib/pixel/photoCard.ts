import { getPaletteById, getSceneById, getWardrobeItemById } from '../data/catalog';
import { SPECIES_PERSONALITY } from '../data/personalities';
import type { PetState } from '../state/simulation';
import { gridToRects, ITEM_COLOR_MAP, paletteToColorMap } from './renderer';
import { SPECIES } from './species';

/**
 * Generates and downloads a crisp retro Polaroid PNG card of the pet.
 */
export function downloadPetPhotoCard(pet: PetState): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;

  const canvas = document.createElement('canvas');
  canvas.width = 360;
  canvas.height = 440;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;

  ctx.imageSmoothingEnabled = false;

  // Polaroid outer card
  ctx.fillStyle = '#fff7e6';
  ctx.fillRect(0, 0, 360, 440);
  ctx.strokeStyle = '#231934';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 352, 432);

  // Inner photo window (24, 24, 312, 270)
  const scene = getSceneById(pet.sceneId);
  const wx = 24;
  const wy = 24;
  const ww = 312;
  const wh = 270;

  ctx.fillStyle = pet.isSleeping ? scene.nightBg : scene.dayBg;
  ctx.fillRect(wx, wy, ww, wh);

  // Horizon floor & accent
  ctx.fillStyle = scene.floorColor;
  ctx.fillRect(wx, wy + 190, ww, 80);
  ctx.fillStyle = scene.accentColor;
  ctx.fillRect(wx, wy + 186, ww, 6);

  // Subtle decorative stars/pixels
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  for (const [sx, sy] of [
    [44, 48],
    [110, 38],
    [265, 52],
    [300, 74]
  ]) {
    ctx.fillRect(sx, sy, 6, 6);
  }

  // Photo window border
  ctx.strokeStyle = '#231934';
  ctx.lineWidth = 6;
  ctx.strokeRect(wx, wy, ww, wh);

  // Draw pet 24x24 scaled 9x -> 216x216 centered
  const scale = 9;
  const ox = wx + Math.floor((ww - 24 * scale) / 2);
  const oy = wy + 34;

  const speciesDef = SPECIES[pet.species];
  const expr = pet.isSleeping ? 'sleep' : 'happy';
  const exprOffsetY = expr === 'happy' ? -1 : 1;

  // Pixel shadow
  ctx.fillStyle = 'rgba(35, 25, 52, 0.22)';
  ctx.fillRect(ox + 6 * scale, oy + 22 * scale, 12 * scale, scale);

  const drawLayer = (
    rects: ReturnType<typeof gridToRects>,
    dx = 0,
    dy = 0
  ) => {
    for (const r of rects) {
      ctx.fillStyle = r.color;
      ctx.fillRect(
        ox + (r.x + dx) * scale,
        oy + (r.y + dy) * scale,
        r.w * scale,
        scale
      );
    }
  };

  const extraItem = getWardrobeItemById(pet.equipped.extra);
  if (extraItem) {
    drawLayer(
      gridToRects(extraItem.grid, ITEM_COLOR_MAP),
      speciesDef.anchors.extra[0],
      speciesDef.anchors.extra[1] + exprOffsetY
    );
  }

  const paletteMap = paletteToColorMap(getPaletteById(pet.paletteId).colors);
  drawLayer(gridToRects(speciesDef.frames[expr], paletteMap));

  const bodyItem = getWardrobeItemById(pet.equipped.body);
  if (bodyItem) {
    drawLayer(
      gridToRects(bodyItem.grid, ITEM_COLOR_MAP),
      speciesDef.anchors.body[0],
      speciesDef.anchors.body[1] + exprOffsetY
    );
  }

  const faceItem = getWardrobeItemById(pet.equipped.face);
  if (faceItem) {
    drawLayer(
      gridToRects(faceItem.grid, ITEM_COLOR_MAP),
      speciesDef.anchors.face[0],
      speciesDef.anchors.face[1] + exprOffsetY
    );
  }

  const hatItem = getWardrobeItemById(pet.equipped.hat);
  if (hatItem) {
    drawLayer(
      gridToRects(hatItem.grid, ITEM_COLOR_MAP),
      speciesDef.anchors.hat[0],
      speciesDef.anchors.hat[1] + exprOffsetY
    );
  }

  // Footer details
  const personality = SPECIES_PERSONALITY[pet.species];
  ctx.fillStyle = '#231934';
  ctx.font = 'bold 28px monospace';
  ctx.fillText(pet.name, 26, 336);

  ctx.fillStyle = '#5b4d73';
  ctx.font = 'bold 16px monospace';
  ctx.fillText(`Nv.${pet.level} • ${speciesDef.name}`, 26, 366);
  ctx.fillText(personality.traitName, 26, 392);

  // Retro badge
  ctx.fillStyle = '#231934';
  ctx.fillRect(244, 384, 92, 30);
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('AMIGO', 265, 405);

  const slug =
    pet.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'pet';

  const url = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.href = url;
  link.download = `amigo-${slug}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  return true;
}
