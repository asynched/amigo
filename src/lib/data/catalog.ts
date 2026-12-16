import type { PaletteColors, PixelGrid, WardrobeSlot } from '../pixel/types';
import { WARDROBE_GRIDS } from '../pixel/wardrobe';
import type { PixelIconId } from '../pixel/icons';

export interface PaletteItem {
  id: string;
  name: string;
  price: number;
  unlockLevel: number;
  colors: PaletteColors;
}

export interface WardrobeCatalogItem {
  id: string;
  name: string;
  slot: WardrobeSlot;
  price: number;
  unlockLevel: number;
  grid: PixelGrid;
}

export interface SceneItem {
  id: string;
  name: string;
  description: string;
  price: number;
  unlockLevel: number;
  dayBg: string;
  nightBg: string;
  floorColor: string;
  accentColor: string;
}

export interface FoodItem {
  id: string;
  name: string;
  icon: PixelIconId;
  price: number;
  hungerGain: number;
  happinessGain: number;
  xpGain: number;
}

export const PALETTES: PaletteItem[] = [
  {
    id: 'caramelo',
    name: 'Caramelo Clássico',
    price: 0,
    unlockLevel: 1,
    colors: {
      outline: '#231934',
      primary: '#f5a642',
      secondary: '#fde3a7',
      highlight: '#fff4d6',
      accent: '#b85c2b',
      eye: '#231934',
      white: '#ffffff',
      blush: '#ff7d9e'
    }
  },
  {
    id: 'creme',
    name: 'Baunilha Suave',
    price: 0,
    unlockLevel: 1,
    colors: {
      outline: '#2b2038',
      primary: '#f7d8a8',
      secondary: '#fff5e4',
      highlight: '#ffffff',
      accent: '#e08b67',
      eye: '#231934',
      white: '#ffffff',
      blush: '#ff85a1'
    }
  },
  {
    id: 'raposa',
    name: 'Laranja Outono',
    price: 0,
    unlockLevel: 1,
    colors: {
      outline: '#231934',
      primary: '#f97316',
      secondary: '#fff1e6',
      highlight: '#ffffff',
      accent: '#7c2d12',
      eye: '#231934',
      white: '#ffffff',
      blush: '#fb7185'
    }
  },
  {
    id: 'menta',
    name: 'Verde Lagoa',
    price: 0,
    unlockLevel: 1,
    colors: {
      outline: '#1b2e26',
      primary: '#4ade80',
      secondary: '#d9f99d',
      highlight: '#bbf7d0',
      accent: '#15803d',
      eye: '#1b2e26',
      white: '#ffffff',
      blush: '#fb7185'
    }
  },
  {
    id: 'mel',
    name: 'Mel Dourado',
    price: 0,
    unlockLevel: 1,
    colors: {
      outline: '#231934',
      primary: '#facc15',
      secondary: '#fef08a',
      highlight: '#e0f2fe',
      accent: '#3b254a',
      eye: '#231934',
      white: '#ffffff',
      blush: '#fb7185'
    }
  },
  {
    id: 'algodao',
    name: 'Algodão Doce',
    price: 25,
    unlockLevel: 1,
    colors: {
      outline: '#2c1e4a',
      primary: '#f9a8d4',
      secondary: '#fdf2f8',
      highlight: '#bae6fd',
      accent: '#c084fc',
      eye: '#2c1e4a',
      white: '#ffffff',
      blush: '#f43f5e'
    }
  },
  {
    id: 'ceu',
    name: 'Céu Estrelado',
    price: 35,
    unlockLevel: 2,
    colors: {
      outline: '#1e1b4b',
      primary: '#60a5fa',
      secondary: '#e0f2fe',
      highlight: '#fde047',
      accent: '#1d4ed8',
      eye: '#1e1b4b',
      white: '#ffffff',
      blush: '#f472b6'
    }
  },
  {
    id: 'lavanda',
    name: 'Uva Lavanda',
    price: 45,
    unlockLevel: 2,
    colors: {
      outline: '#24153b',
      primary: '#c084fc',
      secondary: '#f3e8ff',
      highlight: '#fde68a',
      accent: '#7e22ce',
      eye: '#24153b',
      white: '#ffffff',
      blush: '#fb7185'
    }
  },
  {
    id: 'gb-classico',
    name: 'Portátil 1989',
    price: 60,
    unlockLevel: 3,
    colors: {
      outline: '#0f380f',
      primary: '#8bac0f',
      secondary: '#9bbc0f',
      highlight: '#c4d85b',
      accent: '#306230',
      eye: '#0f380f',
      white: '#c4d85b',
      blush: '#306230'
    }
  },
  {
    id: 'meia-noite',
    name: 'Sombra Neon',
    price: 80,
    unlockLevel: 4,
    colors: {
      outline: '#0b0914',
      primary: '#475569',
      secondary: '#cbd5e1',
      highlight: '#67e8f9',
      accent: '#22d3ee',
      eye: '#0b0914',
      white: '#67e8f9',
      blush: '#f472b6'
    }
  },
  {
    id: 'sakura',
    name: 'Flor de Cerejeira',
    price: 35,
    unlockLevel: 2,
    colors: {
      outline: '#2b192e',
      primary: '#fbcfe8',
      secondary: '#fff1f2',
      highlight: '#ffffff',
      accent: '#ec4899',
      eye: '#2b192e',
      white: '#ffffff',
      blush: '#f43f5e'
    }
  },
  {
    id: 'oceano',
    name: 'Brisa do Mar',
    price: 40,
    unlockLevel: 2,
    colors: {
      outline: '#0f2936',
      primary: '#2dd4bf',
      secondary: '#ccfbf1',
      highlight: '#f0fdfa',
      accent: '#0284c7',
      eye: '#0f2936',
      white: '#ffffff',
      blush: '#fb7185'
    }
  },
  {
    id: 'por-do-sol',
    name: 'Pôr do Sol',
    price: 55,
    unlockLevel: 3,
    colors: {
      outline: '#2d142c',
      primary: '#fb7185',
      secondary: '#fde68a',
      highlight: '#fff7ed',
      accent: '#a855f7',
      eye: '#2d142c',
      white: '#ffffff',
      blush: '#f43f5e'
    }
  },
  {
    id: 'dourado',
    name: 'Ouro Real',
    price: 95,
    unlockLevel: 5,
    colors: {
      outline: '#291b09',
      primary: '#fbbf24',
      secondary: '#fef3c7',
      highlight: '#ffffff',
      accent: '#b45309',
      eye: '#291b09',
      white: '#ffffff',
      blush: '#fb7185'
    }
  }
];

export const WARDROBE_ITEMS: WardrobeCatalogItem[] = [
  // Chapéus
  {
    id: 'hat-cap',
    name: 'Boné Retrô',
    slot: 'hat',
    price: 20,
    unlockLevel: 1,
    grid: WARDROBE_GRIDS['hat-cap'].grid
  },
  {
    id: 'hat-bow',
    name: 'Lacinho Fofo',
    slot: 'hat',
    price: 20,
    unlockLevel: 1,
    grid: WARDROBE_GRIDS['hat-bow'].grid
  },
  {
    id: 'hat-beanie',
    name: 'Gorro de Lã',
    slot: 'hat',
    price: 35,
    unlockLevel: 2,
    grid: WARDROBE_GRIDS['hat-beanie'].grid
  },
  {
    id: 'hat-mushroom',
    name: 'Chapéu Cogumelo',
    slot: 'hat',
    price: 50,
    unlockLevel: 3,
    grid: WARDROBE_GRIDS['hat-mushroom'].grid
  },
  {
    id: 'hat-wizard',
    name: 'Chapéu de Mago',
    slot: 'hat',
    price: 65,
    unlockLevel: 4,
    grid: WARDROBE_GRIDS['hat-wizard'].grid
  },
  {
    id: 'hat-crown',
    name: 'Coroa Dourada',
    slot: 'hat',
    price: 95,
    unlockLevel: 5,
    grid: WARDROBE_GRIDS['hat-crown'].grid
  },
  {
    id: 'hat-chef',
    name: 'Chapéu de Chef',
    slot: 'hat',
    price: 30,
    unlockLevel: 2,
    grid: WARDROBE_GRIDS['hat-chef'].grid
  },
  {
    id: 'hat-flower',
    name: 'Presilha Flor',
    slot: 'hat',
    price: 25,
    unlockLevel: 1,
    grid: WARDROBE_GRIDS['hat-flower'].grid
  },
  {
    id: 'hat-halo',
    name: 'Auréola Brilhante',
    slot: 'hat',
    price: 85,
    unlockLevel: 5,
    grid: WARDROBE_GRIDS['hat-halo'].grid
  },

  // Rosto
  {
    id: 'face-bandaid',
    name: 'Band-aid Fofo',
    slot: 'face',
    price: 15,
    unlockLevel: 1,
    grid: WARDROBE_GRIDS['face-bandaid'].grid
  },
  {
    id: 'face-round',
    name: 'Óculos Redondos',
    slot: 'face',
    price: 30,
    unlockLevel: 1,
    grid: WARDROBE_GRIDS['face-round'].grid
  },
  {
    id: 'face-shades',
    name: 'Óculos 8-bit',
    slot: 'face',
    price: 45,
    unlockLevel: 2,
    grid: WARDROBE_GRIDS['face-shades'].grid
  },
  {
    id: 'face-heart',
    name: 'Óculos Coração',
    slot: 'face',
    price: 55,
    unlockLevel: 3,
    grid: WARDROBE_GRIDS['face-heart'].grid
  },
  {
    id: 'face-monocle',
    name: 'Monóculo Chique',
    slot: 'face',
    price: 70,
    unlockLevel: 4,
    grid: WARDROBE_GRIDS['face-monocle'].grid
  },
  {
    id: 'face-star',
    name: 'Óculos Estrela',
    slot: 'face',
    price: 50,
    unlockLevel: 3,
    grid: WARDROBE_GRIDS['face-star'].grid
  },
  {
    id: 'face-blush',
    name: 'Bochecha Extra',
    slot: 'face',
    price: 20,
    unlockLevel: 1,
    grid: WARDROBE_GRIDS['face-blush'].grid
  },
  {
    id: 'face-mustache',
    name: 'Bigode Retrô',
    slot: 'face',
    price: 40,
    unlockLevel: 2,
    grid: WARDROBE_GRIDS['face-mustache'].grid
  },

  // Roupas
  {
    id: 'body-scarf',
    name: 'Cachecol Vermelho',
    slot: 'body',
    price: 25,
    unlockLevel: 1,
    grid: WARDROBE_GRIDS['body-scarf'].grid
  },
  {
    id: 'body-bowtie',
    name: 'Gravata Borboleta',
    slot: 'body',
    price: 25,
    unlockLevel: 1,
    grid: WARDROBE_GRIDS['body-bowtie'].grid
  },
  {
    id: 'body-striped',
    name: 'Camisa Listrada',
    slot: 'body',
    price: 40,
    unlockLevel: 2,
    grid: WARDROBE_GRIDS['body-striped'].grid
  },
  {
    id: 'body-overalls',
    name: 'Macacão Jeans',
    slot: 'body',
    price: 55,
    unlockLevel: 3,
    grid: WARDROBE_GRIDS['body-overalls'].grid
  },
  {
    id: 'body-sweater',
    name: 'Suéter Coração',
    slot: 'body',
    price: 65,
    unlockLevel: 4,
    grid: WARDROBE_GRIDS['body-sweater'].grid
  },
  {
    id: 'body-cape',
    name: 'Capa de Herói',
    slot: 'body',
    price: 85,
    unlockLevel: 5,
    grid: WARDROBE_GRIDS['body-cape'].grid
  },
  {
    id: 'body-hoodie',
    name: 'Moletom Verde',
    slot: 'body',
    price: 45,
    unlockLevel: 2,
    grid: WARDROBE_GRIDS['body-hoodie'].grid
  },
  {
    id: 'body-kimono',
    name: 'Quimono Floral',
    slot: 'body',
    price: 60,
    unlockLevel: 3,
    grid: WARDROBE_GRIDS['body-kimono'].grid
  },
  {
    id: 'body-armor',
    name: 'Armadura Pixel',
    slot: 'body',
    price: 95,
    unlockLevel: 6,
    grid: WARDROBE_GRIDS['body-armor'].grid
  },

  // Extras
  {
    id: 'extra-heart',
    name: 'Coração Flutuante',
    slot: 'extra',
    price: 20,
    unlockLevel: 1,
    grid: WARDROBE_GRIDS['extra-heart'].grid
  },
  {
    id: 'extra-balloon',
    name: 'Balão Vermelho',
    slot: 'extra',
    price: 35,
    unlockLevel: 2,
    grid: WARDROBE_GRIDS['extra-balloon'].grid
  },
  {
    id: 'extra-star',
    name: 'Estrela Brilhante',
    slot: 'extra',
    price: 50,
    unlockLevel: 3,
    grid: WARDROBE_GRIDS['extra-star'].grid
  },
  {
    id: 'extra-console',
    name: 'Portátil Retrô',
    slot: 'extra',
    price: 70,
    unlockLevel: 4,
    grid: WARDROBE_GRIDS['extra-console'].grid
  },
  {
    id: 'extra-wings',
    name: 'Asinhas de Anjo',
    slot: 'extra',
    price: 90,
    unlockLevel: 5,
    grid: WARDROBE_GRIDS['extra-wings'].grid
  },
  {
    id: 'extra-music',
    name: 'Nota Musical',
    slot: 'extra',
    price: 30,
    unlockLevel: 2,
    grid: WARDROBE_GRIDS['extra-music'].grid
  },
  {
    id: 'extra-petmini',
    name: 'Mini Fantasminha',
    slot: 'extra',
    price: 60,
    unlockLevel: 4,
    grid: WARDROBE_GRIDS['extra-petmini'].grid
  },
  {
    id: 'extra-sparkle',
    name: 'Aura Brilhante',
    slot: 'extra',
    price: 80,
    unlockLevel: 5,
    grid: WARDROBE_GRIDS['extra-sparkle'].grid
  }
];

export const SCENES: SceneItem[] = [
  {
    id: 'quarto-cozy',
    name: 'Quarto Cozy',
    description: 'Tapete macio, janela com nuvens e abajur.',
    price: 0,
    unlockLevel: 1,
    dayBg: '#d8e7ff',
    nightBg: '#1c1836',
    floorColor: '#f4c88c',
    accentColor: '#ff7d9e'
  },
  {
    id: 'jardim-sol',
    name: 'Jardim Florido',
    description: 'Graminha verde, cerquinha e flores coloridas.',
    price: 40,
    unlockLevel: 1,
    dayBg: '#8ce0ff',
    nightBg: '#182442',
    floorColor: '#62c95d',
    accentColor: '#fde047'
  },
  {
    id: 'praia-pixel',
    name: 'Praia Ensolarada',
    description: 'Mar azulzinho, areia dourada e palmeira.',
    price: 60,
    unlockLevel: 2,
    dayBg: '#7dd3fc',
    nightBg: '#132447',
    floorColor: '#fde68a',
    accentColor: '#38bdf8'
  },
  {
    id: 'fliperama',
    name: 'Fliperama Neon',
    description: 'Luzes retrô, tapete quadriculado e máquinas.',
    price: 80,
    unlockLevel: 3,
    dayBg: '#2e1d4f',
    nightBg: '#150d26',
    floorColor: '#4c2c7a',
    accentColor: '#22d3ee'
  },
  {
    id: 'espaco-retro',
    name: 'Estação Espacial',
    description: 'Janela para planetas, estrelas e nave pixel.',
    price: 110,
    unlockLevel: 4,
    dayBg: '#161130',
    nightBg: '#0b081a',
    floorColor: '#64748b',
    accentColor: '#a855f7'
  },
  {
    id: 'cafeteria-cozy',
    name: 'Cafeteria Cozy',
    description: 'Balcão de café quentinho, vitrine e vaporzinho.',
    price: 55,
    unlockLevel: 2,
    dayBg: '#fde6c4',
    nightBg: '#2b1c17',
    floorColor: '#b45309',
    accentColor: '#f59e0b'
  },
  {
    id: 'floresta-magica',
    name: 'Floresta Mágica',
    description: 'Cogumelos brilhantes e vaga-lumes encantados.',
    price: 75,
    unlockLevel: 3,
    dayBg: '#1d4d3e',
    nightBg: '#0c231c',
    floorColor: '#15803d',
    accentColor: '#4ade80'
  },
  {
    id: 'montanha-neve',
    name: 'Montanha Nevada',
    description: 'Picos gelados, pinheiros e floquinhos de neve.',
    price: 95,
    unlockLevel: 4,
    dayBg: '#bae6fd',
    nightBg: '#172554',
    floorColor: '#f1f5f9',
    accentColor: '#38bdf8'
  }
];

export const FOODS: FoodItem[] = [
  {
    id: 'racao',
    name: 'Ração Básica',
    icon: 'meat',
    price: 0,
    hungerGain: 22,
    happinessGain: 4,
    xpGain: 6
  },
  {
    id: 'maca',
    name: 'Maçã Crocante',
    icon: 'apple',
    price: 5,
    hungerGain: 32,
    happinessGain: 10,
    xpGain: 10
  },
  {
    id: 'melancia',
    name: 'Melancia Fresca',
    icon: 'watermelon',
    price: 8,
    hungerGain: 28,
    happinessGain: 18,
    xpGain: 12
  },
  {
    id: 'bolinho',
    name: 'Bolinho Doce',
    icon: 'cake',
    price: 12,
    hungerGain: 45,
    happinessGain: 20,
    xpGain: 15
  },
  {
    id: 'sorvete',
    name: 'Sorvete Morango',
    icon: 'icecream',
    price: 16,
    hungerGain: 38,
    happinessGain: 30,
    xpGain: 18
  },
  {
    id: 'pizza',
    name: 'Pizza Quentinha',
    icon: 'pizza',
    price: 18,
    hungerGain: 58,
    happinessGain: 26,
    xpGain: 20
  },
  {
    id: 'sushi',
    name: 'Combinado Sushi',
    icon: 'sushi',
    price: 22,
    hungerGain: 52,
    happinessGain: 32,
    xpGain: 24
  },
  {
    id: 'ramen',
    name: 'Lámen Quentinho',
    icon: 'ramen',
    price: 24,
    hungerGain: 75,
    happinessGain: 28,
    xpGain: 26
  }
];

export function getPaletteById(id: string): PaletteItem {
  return PALETTES.find((p) => p.id === id) ?? PALETTES[0];
}

export function getWardrobeItemById(id: string | null): WardrobeCatalogItem | null {
  if (!id) return null;
  return WARDROBE_ITEMS.find((item) => item.id === id) ?? null;
}

export function getSceneById(id: string): SceneItem {
  return SCENES.find((s) => s.id === id) ?? SCENES[0];
}

export function getFoodById(id: string): FoodItem {
  return FOODS.find((f) => f.id === id) ?? FOODS[0];
}
