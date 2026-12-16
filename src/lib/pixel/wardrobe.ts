import type { PixelGrid, WardrobeSlot } from './types';

function padGrid(rows: string[]): string[] {
  return rows.map((row) => {
    if (row.length !== 24) {
      throw new Error(`Invalid wardrobe row length ${row.length}: "${row}"`);
    }
    return row;
  });
}

export interface WardrobeGridDef {
  id: string;
  slot: WardrobeSlot;
  grid: PixelGrid;
}

const EMPTY_ROW = '........................';

function buildGrid(topRows: Record<number, string>): PixelGrid {
  const rows: string[] = [];
  for (let y = 0; y < 24; y++) {
    rows.push(topRows[y] ?? EMPTY_ROW);
  }
  return padGrid(rows);
}

export const WARDROBE_GRIDS: Record<string, WardrobeGridDef> = {
  // ---- HAT ----
  'hat-cap': {
    id: 'hat-cap',
    slot: 'hat',
    grid: buildGrid({
      1: '........oooooo..........',
      2: '.......orrrrrro.........',
      3: '......orrwwwrrro........',
      4: '.....orrrrrrrrrrooooo...',
      5: '.....oooooooooooooooo...',
      6: '........................'
    })
  },
  'hat-bow': {
    id: 'hat-bow',
    slot: 'hat',
    grid: buildGrid({
      2: '......oo....oo..........',
      3: '.....oppooooppo.........',
      4: '.....oppmmppmpo.........',
      5: '......oo....oo..........'
    })
  },
  'hat-beanie': {
    id: 'hat-beanie',
    slot: 'hat',
    grid: buildGrid({
      0: '..........oooo..........',
      1: '.........owwwwo.........',
      2: '.......oooooooooo.......',
      3: '......obbbbbbbbbbo......',
      4: '.....onnnnnnnnnnnno.....',
      5: '.....oooooooooooooo.....'
    })
  },
  'hat-mushroom': {
    id: 'hat-mushroom',
    slot: 'hat',
    grid: buildGrid({
      0: '.......oooooooooo.......',
      1: '.....oorwwrrrrwwroo.....',
      2: '....orrwwwrrrrwwwrro....',
      3: '....orrrrrrwwrrrrrro....',
      4: '.....oooooooooooooo.....'
    })
  },
  'hat-wizard': {
    id: 'hat-wizard',
    slot: 'hat',
    grid: buildGrid({
      0: '...........ooo..........',
      1: '..........ovvvo.........',
      2: '.........ovvyvvo........',
      3: '........ouuuuuuuo.......',
      4: '.....oooooooooooooo.....',
      5: '....ovvvvvvvvvvvvvvo....',
      6: '.....oooooooooooooo.....'
    })
  },
  'hat-crown': {
    id: 'hat-crown',
    slot: 'hat',
    grid: buildGrid({
      1: '......oo..oo..oo........',
      2: '......gyoogyoogy........',
      3: '.....oyyyyyyyyyyo.......',
      4: '.....oggroggygggo.......',
      5: '.....oooooooooooo.......'
    })
  },
  'hat-chef': {
    id: 'hat-chef',
    slot: 'hat',
    grid: buildGrid({
      0: '......oooo..oooo........',
      1: '....oowwwwoowwwwoo......',
      2: '....owwwwwwwwwwwwo......',
      3: '.....owwwwwwwwwwo.......',
      4: '.....owsswwwwsswo.......',
      5: '.....oooooooooooo.......'
    })
  },
  'hat-flower': {
    id: 'hat-flower',
    slot: 'hat',
    grid: buildGrid({
      1: '..............oooo......',
      2: '.............oppppo.....',
      3: '......llll..oppyyppo....',
      4: '.....ollllo..oppppo.....',
      5: '......oooo....oooo......'
    })
  },
  'hat-halo': {
    id: 'hat-halo',
    slot: 'hat',
    grid: buildGrid({
      0: '.......oooooooooo.......',
      1: '......oyyyyyyyyyyo......',
      2: '......oyyooooooooy......',
      3: '.......oooooooooo.......'
    })
  },

  // ---- FACE ----
  'face-bandaid': {
    id: 'face-bandaid',
    slot: 'face',
    grid: buildGrid({
      9:  '...............oooo.....',
      10: '..............ohhhho....',
      11: '..............ohkkho....',
      12: '...............oooo.....'
    })
  },
  'face-round': {
    id: 'face-round',
    slot: 'face',
    grid: buildGrid({
      7:  '......oooo....oooo......',
      8:  '.....oozzo....ozzoo.....',
      9:  '.....o.zzo.oo.ozz.o.....',
      10: '......oooo....oooo......'
    })
  },
  'face-shades': {
    id: 'face-shades',
    slot: 'face',
    grid: buildGrid({
      8:  '.....oooooooooooooo.....',
      9:  '.....okwkkkoookwkkko....',
      10: '......oooo....oooo......'
    })
  },
  'face-heart': {
    id: 'face-heart',
    slot: 'face',
    grid: buildGrid({
      7:  '.....oooooo..oooooo.....',
      8:  '....orpppppoopppppro....',
      9:  '.....orpppo..orpppo.....',
      10: '......orpo....orpo......'
    })
  },
  'face-monocle': {
    id: 'face-monocle',
    slot: 'face',
    grid: buildGrid({
      7:  '.............ooooo......',
      8:  '............ogzzggo.....',
      9:  '............ogzzggo.....',
      10: '.............ooooog.....',
      11: '.................og.....',
      12: '..................o.....'
    })
  },
  'face-star': {
    id: 'face-star',
    slot: 'face',
    grid: buildGrid({
      7:  '.....oooo....oooo.......',
      8:  '....oyyyyo..oyyyyo......',
      9:  '.....oyyo.oo.oyyo.......',
      10: '....oy..yo..oy..yo......'
    })
  },
  'face-blush': {
    id: 'face-blush',
    slot: 'face',
    grid: buildGrid({
      10: '.....ppp......ppp.......',
      11: '....ppppp....ppppp......'
    })
  },
  'face-mustache': {
    id: 'face-mustache',
    slot: 'face',
    grid: buildGrid({
      11: '........oooooooo........',
      12: '......ookkkookkkoo......',
      13: '.......ooo....ooo.......'
    })
  },

  // ---- BODY ----
  'body-scarf': {
    id: 'body-scarf',
    slot: 'body',
    grid: buildGrid({
      13: '.......oooooooooo.......',
      14: '......orrrrrrrrrro......',
      15: '......ooorroooooooo.....',
      16: '........orro............',
      17: '........oddo............',
      18: '........oooo............'
    })
  },
  'body-bowtie': {
    id: 'body-bowtie',
    slot: 'body',
    grid: buildGrid({
      13: '........oo....oo........',
      14: '.......orriooirro.......'.replace(/i/g, 'r'),
      15: '.......orroddorro.......',
      16: '........oo....oo........'
    })
  },
  'body-striped': {
    id: 'body-striped',
    slot: 'body',
    grid: buildGrid({
      14: '......oooooooooooo......',
      15: '.....obbbbbbbbbbbbo.....',
      16: '.....owwwwwwwwwwwwo.....',
      17: '.....obbbbbbbbbbbbo.....',
      18: '.....owwwwwwwwwwwwo.....',
      19: '......oooooooooooo......'
    })
  },
  'body-overalls': {
    id: 'body-overalls',
    slot: 'body',
    grid: buildGrid({
      14: '.......oo......oo.......',
      15: '......onnoooooonno......',
      16: '......onnynnnnynno......',
      17: '......onnnnnnnnnno......',
      18: '......onnnnooonnno......',
      19: '.......oooo..oooo.......'
    })
  },
  'body-cape': {
    id: 'body-cape',
    slot: 'body',
    grid: buildGrid({
      13: '......oooooooooooo......',
      14: '.....orrrggggggrrro.....',
      15: '....oorrrrrrrrrrrroo....',
      16: '....orrrrrrrrrrrrrro....',
      17: '....orrrrrrrrrrrrrro....',
      18: '....oddddddddddddddo....',
      19: '.....oooooooooooooo.....'
    })
  },
  'body-sweater': {
    id: 'body-sweater',
    slot: 'body',
    grid: buildGrid({
      14: '......oooooooooooo......',
      15: '.....oppppppppppppo.....',
      16: '.....opppprrrpppppo.....',
      17: '.....oppppprppppppo.....',
      18: '.....oppppppppppppo.....',
      19: '......oooooooooooo......'
    })
  },
  'body-hoodie': {
    id: 'body-hoodie',
    slot: 'body',
    grid: buildGrid({
      13: '......oooooooooooo......',
      14: '.....ollllllllllllo.....',
      15: '....ollwwllllllwwllo....',
      16: '....ollllllllllllllo....',
      17: '....olllllfffflllllo....',
      18: '....ollllllllllllllo....',
      19: '.....oooooooooooooo.....'
    })
  },
  'body-kimono': {
    id: 'body-kimono',
    slot: 'body',
    grid: buildGrid({
      14: '......oooooooooooo......',
      15: '.....ovvvvppppvvvvo.....',
      16: '.....ovvvvvppvvvvvo.....',
      17: '.....oyyyyyyyyyyyyo.....',
      18: '.....ovvvvvvvvvvvvo.....',
      19: '......oooooooooooo......'
    })
  },
  'body-armor': {
    id: 'body-armor',
    slot: 'body',
    grid: buildGrid({
      14: '......oooooooooooo......',
      15: '.....ossssggggsssso.....',
      16: '.....osswsssssswsso.....',
      17: '.....okkkkggggkkkko.....',
      18: '.....osssssssssssso.....',
      19: '......oooooooooooo......'
    })
  },

  // ---- EXTRA ----
  'extra-heart': {
    id: 'extra-heart',
    slot: 'extra',
    grid: buildGrid({
      2: '..................oo.oo.',
      3: '.................orrorro',
      4: '.................orrrrro',
      5: '..................orrro.',
      6: '...................oro..'
    })
  },
  'extra-balloon': {
    id: 'extra-balloon',
    slot: 'extra',
    grid: buildGrid({
      1:  '..oooo..................',
      2:  '.orwwro.................',
      3:  '.orrrro.................',
      4:  '.orrddo.................',
      5:  '..oooo..................',
      6:  '...o....................',
      7:  '....o...................',
      8:  '....o...................',
      9:  '.....o..................',
      10: '.....o..................'
    })
  },
  'extra-star': {
    id: 'extra-star',
    slot: 'extra',
    grid: buildGrid({
      2: '...................oo...',
      3: '..................oyyo..',
      4: '................ooyyyyoo',
      5: '.................oyyyyo.',
      6: '................oyy..yyo',
      7: '................oo....oo'
    })
  },
  'extra-wings': {
    id: 'extra-wings',
    slot: 'extra',
    grid: buildGrid({
      12: '..ooo..............ooo..',
      13: '.owwwo............owwwo.',
      14: '.owzzwo..........owzzwo.',
      15: '..owwwo..........owwwo..',
      16: '...ooo............ooo...'
    })
  },
  'extra-console': {
    id: 'extra-console',
    slot: 'extra',
    grid: buildGrid({
      15: '..................ooooo.',
      16: '.................okzzko.',
      17: '.................okzzko.',
      18: '.................okkkko.',
      19: '.................okrpko.',
      20: '..................ooooo.'
    })
  },
  'extra-music': {
    id: 'extra-music',
    slot: 'extra',
    grid: buildGrid({
      1: '..oooo..................',
      2: '.ovvvvo.................',
      3: '.ov..vo.................',
      4: 'oov.oov.................',
      5: 'ovv.ovv.................',
      6: '.oo..oo.................'
    })
  },
  'extra-petmini': {
    id: 'extra-petmini',
    slot: 'extra',
    grid: buildGrid({
      16: '..................oooo..',
      17: '.................owwwwo.',
      18: '.................owkkwo.',
      19: '.................owppwo.',
      20: '..................oooo..'
    })
  },
  'extra-sparkle': {
    id: 'extra-sparkle',
    slot: 'extra',
    grid: buildGrid({
      1: '..yy................yy..',
      2: '.yyyy..............yyyy.',
      3: '..yy................yy..',
      10: '.zz.....................',
      11: 'zzzz................zz..',
      12: '.zz................zzzz.'
    })
  }
};
