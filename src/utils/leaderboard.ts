import { DEFAULT_LEADERBOARD } from '../data/foods';
import { LeaderboardEntry } from '../types/game';

const STORAGE_KEY = 'yummy_word_chef_leaderboard_v1';

export function getLeaderboard(): LeaderboardEntry[] {
  if (typeof window === 'undefined') return DEFAULT_LEADERBOARD;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_LEADERBOARD));
      return DEFAULT_LEADERBOARD;
    }
    const parsed = JSON.parse(raw) as LeaderboardEntry[];
    if (!Array.isArray(parsed)) return DEFAULT_LEADERBOARD;
    return parsed.sort((a, b) => b.score - a.score || b.accuracy - a.accuracy);
  } catch {
    return DEFAULT_LEADERBOARD;
  }
}

export function saveLeaderboardEntry(entry: LeaderboardEntry): LeaderboardEntry[] {
  const current = getLeaderboard();
  const updated = [...current, entry]
    .sort((a, b) => b.score - a.score || b.accuracy - a.accuracy)
    .slice(0, 20);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
  return updated;
}

export function resetLeaderboardToEmpty(): LeaderboardEntry[] {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify([]));
  } catch {
    // Ignore storage errors
  }
  return [];
}

export function restoreSampleLeaderboard(): LeaderboardEntry[] {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_LEADERBOARD));
  } catch {
    // Ignore storage errors
  }
  return DEFAULT_LEADERBOARD;
}
