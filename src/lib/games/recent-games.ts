import { useSyncExternalStore } from "react";
import type { CatalogGameSummary } from "./catalog-shared";

export type RecentGame = CatalogGameSummary & { playedAt: number };
export const HISTORY_LIMIT = 24;
export const CONTINUE_PLAYING_LIMIT = 12;
const emptyHistory: RecentGame[] = [];
let history: RecentGame[] = emptyHistory;
const listeners = new Set<() => void>();

// Visit-only state. Persistent storage can be connected without changing the UI.
export function addRecentGame(items: RecentGame[], game: CatalogGameSummary, playedAt: number): RecentGame[] {
  return [{ slug: game.slug, title: game.title, category: game.category, thumbnail: game.thumbnail, playedAt },
    ...items.filter(item => item.slug !== game.slug)].slice(0, HISTORY_LIMIT);
}

function publish(items: RecentGame[]) {
  history = items;
  listeners.forEach(listener => listener());
}

export function recordRecentGame(game: CatalogGameSummary) {
  publish(addRecentGame(history, game, Date.now()));
}

export function removeRecentGame(slug: string) {
  publish(history.filter(game => game.slug !== slug));
}

export function clearRecentGames() {
  publish(emptyHistory);
}

export function getRecentGames() { return history; }
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
export function useRecentGames() {
  return useSyncExternalStore(subscribe, getRecentGames, () => emptyHistory);
}