export type FoodCategory = 'cheese' | 'soup' | 'pasta' | 'vegetables' | 'sandwich';

export interface FoodDefinition {
  id: FoodCategory;
  word: string;
  syllables: string;
  zhHint: string;
  image: string;
  accentHex: string;
  plateRimClass: string;
  plateSurfaceClass: string;
  textAccentClass: string;
  buttonBgClass: string;
}

export interface SlicedToken {
  uid: string;
  category: FoodCategory;
  slicedAt: number;
  failedAttempts: number;
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  score: number;
  slicedCount: number;
  accuracy: number;
  stars: number;
  timeRemaining: number;
  createdAt: string;
}

export type AppView = 'PLAY' | 'WORDS' | 'LEADERBOARD';

export type GamePhase = 'READY' | 'SLICING' | 'PHASE_TRANSITION' | 'SORTING' | 'SUMMARY';
