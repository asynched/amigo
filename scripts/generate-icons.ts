import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

type RGBA = [number, number, number, number];

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type: string, data: Uint8Array): Uint8Array {
  const typeBytes = Buffer.from(type, 'ascii');
  const lenBuf = new Uint8Array(4);
  new DataView(lenBuf.buffer).setUint32(0, data.length, false);

  const crcInput = new Uint8Array(4 + data.length);
  crcInput.set(typeBytes, 0);
  crcInput.set(data, 4);
  const crc = crc32(crcInput);
  const crcBuf = new Uint8Array(4);
  new DataView(crcBuf.buffer).setUint32(0, crc, false);

  const out = new Uint8Array(12 + data.length);
  out.set(lenBuf, 0);
  out.set(typeBytes, 4);
  out.set(data, 8);
  out.set(crcBuf, 8 + data.length);
  return out;
}

function encodePng(width: number, height: number, pixels: Uint8Array): Uint8Array {
  const signature = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = new Uint8Array(13);
  const view = new DataView(ihdr.buffer);
  view.setUint32(0, width, false);
  view.setUint32(4, height, false);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = new Uint8Array(height * (stride + 1));
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter none
    raw.set(pixels.subarray(y * stride, (y + 1) * stride), y * (stride + 1) + 1);
  }

  const compressed = deflateSync(raw, { level: 9 });
  const ihdrChunk = makeChunk('IHDR', ihdr);
  const idatChunk = makeChunk('IDAT', compressed);
  const iendChunk = makeChunk('IEND', new Uint8Array(0));

  const out = new Uint8Array(signature.length + ihdrChunk.length + idatChunk.length + iendChunk.length);
  let offset = 0;
  for (const part of [signature, ihdrChunk, idatChunk, iendChunk]) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

// 16x16 pixel art mascot icon (cat/fox/tamagotchi heart emblem)
const ICON_GRID = [
  '................',
  '..oo........oo..',
  '.o11o......o11o.',
  '.o121oooooo121o.',
  '.o111111111111o.',
  'o11111111111111o',
  'o11ee111111ee11o',
  'o11ew111111ew11o',
  'o1bb111oo111bb1o',
  'o11111122111111o',
  '.o111111111111o.',
  '..oo11333311oo..',
  '...o13333331o...',
  '...o11333311o...',
  '....oo1111oo....',
  '......oooo......'
];

const ICON_COLORS: Record<string, RGBA> = {
  o: [35, 25, 52, 255],
  '1': [255, 198, 92, 255],
  '2': [255, 232, 163, 255],
  '3': [255, 107, 138, 255],
  e: [35, 25, 52, 255],
  w: [255, 255, 255, 255],
  b: [255, 138, 158, 255]
};

function renderIcon(size: number, maskable: boolean): Uint8Array {
  const pixels = new Uint8Array(size * size * 4);
  const bgTop: RGBA = [44, 30, 74, 255];
  const bgBottom: RGBA = [35, 25, 52, 255];
  const frame: RGBA = [125, 211, 252, 255];
  const sparkle: RGBA = [253, 224, 71, 255];

  const pad = maskable ? Math.floor(size * 0.2) : Math.floor(size * 0.12);
  const spriteArea = size - pad * 2;
  const pixelScale = Math.max(1, Math.floor(spriteArea / 16));
  const actualSprite = pixelScale * 16;
  const offsetX = Math.floor((size - actualSprite) / 2);
  const offsetY = Math.floor((size - actualSprite) / 2);

  for (let y = 0; y < size; y++) {
    const bg = y < size / 2 ? bgTop : bgBottom;
    for (let x = 0; x < size; x++) {
      let color: RGBA = bg;

      // Retro pixel frame inside non-maskable icons
      if (!maskable && size >= 64) {
        const border = Math.max(2, Math.floor(size / 32));
        const inset = Math.max(4, Math.floor(size / 20));
        const inX = x >= inset && x < size - inset;
        const inY = y >= inset && y < size - inset;
        const onEdge =
          inX &&
          inY &&
          (x < inset + border ||
            x >= size - inset - border ||
            y < inset + border ||
            y >= size - inset - border);
        if (onEdge) {
          color = frame;
        }
      }

      // Corner sparkles
      const sp = Math.max(2, Math.floor(size / 32));
      if (
        (x >= offsetX - sp && x < offsetX && y >= offsetY && y < offsetY + sp) ||
        (x >= offsetX + actualSprite &&
          x < offsetX + actualSprite + sp &&
          y >= offsetY + sp &&
          y < offsetY + sp * 2)
      ) {
        color = sparkle;
      }

      // Sprite pixels
      const gx = Math.floor((x - offsetX) / pixelScale);
      const gy = Math.floor((y - offsetY) / pixelScale);
      if (
        x >= offsetX &&
        x < offsetX + actualSprite &&
        y >= offsetY &&
        y < offsetY + actualSprite &&
        gx >= 0 &&
        gx < 16 &&
        gy >= 0 &&
        gy < 16
      ) {
        const token = ICON_GRID[gy][gx];
        if (token !== '.' && ICON_COLORS[token]) {
          color = ICON_COLORS[token];
        }
      }

      const idx = (y * size + x) * 4;
      pixels[idx] = color[0];
      pixels[idx + 1] = color[1];
      pixels[idx + 2] = color[2];
      pixels[idx + 3] = color[3];
    }
  }

  return encodePng(size, size, pixels);
}

const staticDir = join(process.cwd(), 'static');
mkdirSync(staticDir, { recursive: true });

writeFileSync(join(staticDir, 'favicon.png'), renderIcon(64, false));
writeFileSync(join(staticDir, 'apple-touch-icon.png'), renderIcon(180, false));
writeFileSync(join(staticDir, 'icon-192.png'), renderIcon(192, false));
writeFileSync(join(staticDir, 'icon-512.png'), renderIcon(512, false));
writeFileSync(join(staticDir, 'icon-maskable-512.png'), renderIcon(512, true));

console.log('Generated PWA icons in static/');
