import { FoodCategory, FoodDefinition, LeaderboardEntry } from '../types/game';

export const KITCHEN_BACKDROP_IMAGE = '/src/assets/images/kitchen_backdrop_1796107466905.jpg';

export const FOOD_DEFINITIONS: FoodDefinition[] = [
  {
    id: 'cheese',
    word: 'cheese',
    syllables: 'cheese',
    zhHint: '奶酪',
    image: '/src/assets/images/food_cheese_1796107466771.jpg',
    accentHex: '#D97706',
    plateRimClass: 'border-amber-400',
    plateSurfaceClass: 'bg-amber-50/70',
    textAccentClass: 'text-amber-800',
    buttonBgClass: 'bg-amber-500 hover:bg-amber-600',
  },
  {
    id: 'soup',
    word: 'soup',
    syllables: 'soup',
    zhHint: '汤',
    image: '/src/assets/images/food_soup_1796107467869.jpg',
    accentHex: '#DC2626',
    plateRimClass: 'border-rose-400',
    plateSurfaceClass: 'bg-rose-50/70',
    textAccentClass: 'text-rose-800',
    buttonBgClass: 'bg-rose-500 hover:bg-rose-600',
  },
  {
    id: 'pasta',
    word: 'pasta',
    syllables: 'pas · ta',
    zhHint: '意大利面',
    image: '/src/assets/images/food_pasta_1796107467545.jpg',
    accentHex: '#EA580C',
    plateRimClass: 'border-orange-400',
    plateSurfaceClass: 'bg-orange-50/70',
    textAccentClass: 'text-orange-800',
    buttonBgClass: 'bg-orange-500 hover:bg-orange-600',
  },
  {
    id: 'vegetables',
    word: 'vegetables',
    syllables: 'veg · e · ta · bles',
    zhHint: '蔬菜',
    image: '/src/assets/images/food_vegetables_1796107468087.jpg',
    accentHex: '#15803D',
    plateRimClass: 'border-emerald-400',
    plateSurfaceClass: 'bg-emerald-50/70',
    textAccentClass: 'text-emerald-800',
    buttonBgClass: 'bg-emerald-600 hover:bg-emerald-700',
  },
  {
    id: 'sandwich',
    word: 'sandwich',
    syllables: 'sand · wich',
    zhHint: '三明治',
    image: '/src/assets/images/food_sandwich_1796107469117.jpg',
    accentHex: '#0284C7',
    plateRimClass: 'border-sky-400',
    plateSurfaceClass: 'bg-sky-50/70',
    textAccentClass: 'text-sky-800',
    buttonBgClass: 'bg-sky-600 hover:bg-sky-700',
  },
];

export const FOOD_MAP: Record<FoodCategory, FoodDefinition> = FOOD_DEFINITIONS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<FoodCategory, FoodDefinition>
);

export const ITEMS_PER_CATEGORY = 3;
export const TOTAL_SLICING_ITEMS = FOOD_DEFINITIONS.length * ITEMS_PER_CATEGORY; // 15
export const SLICING_DURATION_SECONDS = 60;

export const DEFAULT_LEADERBOARD: LeaderboardEntry[] = [
  {
    id: 'seed-1',
    name: 'Emma · Class 2A',
    score: 520,
    slicedCount: 15,
    accuracy: 100,
    stars: 3,
    timeRemaining: 18,
    createdAt: '2026-11-30T09:15:00.000Z',
  },
  {
    id: 'seed-2',
    name: 'Leo · Class 2A',
    score: 485,
    slicedCount: 15,
    accuracy: 94,
    stars: 3,
    timeRemaining: 14,
    createdAt: '2026-11-30T09:18:00.000Z',
  },
  {
    id: 'seed-3',
    name: 'Mia · Class 2B',
    score: 440,
    slicedCount: 15,
    accuracy: 88,
    stars: 3,
    timeRemaining: 9,
    createdAt: '2026-11-30T09:22:00.000Z',
  },
  {
    id: 'seed-4',
    name: 'Lucas · Class 1C',
    score: 390,
    slicedCount: 14,
    accuracy: 86,
    stars: 2,
    timeRemaining: 0,
    createdAt: '2026-11-30T09:25:00.000Z',
  },
];
