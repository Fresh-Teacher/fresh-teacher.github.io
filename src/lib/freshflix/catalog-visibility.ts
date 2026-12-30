import activeIds from "@/data/freshflix/visible-movie-ids.json";

/** Owner-controlled outage switch. Keep false while the archive provider is available; rebuild summaries after changing it. */
export const MAASOKULUTIMBE_ONLY = false;
const visibleIds = new Set<number>(activeIds);

/** Saved cards stay stored, but archived titles must not appear in My List. Studio titles use ids below -10,000,000,000. */
export function isVisibleMovieCard(card: { id: number; kind: string }): boolean {
  return !MAASOKULUTIMBE_ONLY || card.id <= -10_000_000_000 || (card.kind === "movie" && visibleIds.has(card.id));
}

export function visibleMovieSources<T>(archived: readonly T[], imported: readonly T[], importedOnly = MAASOKULUTIMBE_ONLY): T[] {
  return importedOnly ? [...imported] : [...archived, ...imported];
}