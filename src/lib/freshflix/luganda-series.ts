import rawSeries from "@/data/freshflix/luganda-series.json";
import { toRemoteAssetUrl } from "@/lib/remote-assets";
import { normalizeMovieTitle } from "./luganda-movies";
import type { MediaCardData } from "./movie-catalog";
import type { LugandaSeries } from "./series-episodes";
import { MAASOKULUTIMBE_ONLY } from "./catalog-visibility";

export type { LugandaSeries, SeriesSeason } from "./series-episodes";
export { episodeNumber, episodeUrl, totalEpisodes } from "./series-episodes";


const series = (MAASOKULUTIMBE_ONLY ? [] : rawSeries as LugandaSeries[]).map(entry => ({ ...entry, thumbnail: entry.thumbnail ? toRemoteAssetUrl(entry.thumbnail) : null }));

// Negative IDs in the "tv" kind are local series; hash the slug so reordering keeps links stable.
const byId = new Map<number, LugandaSeries>();
const idBySlug = new Map<string, number>();
for (const entry of series) {
  let hash = 2166136261;
  for (const char of `series:${entry.slug}`) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619) >>> 0;
  let id = -(hash || 1);
  while (byId.has(id)) id -= 1;
  byId.set(id, entry);
  idBySlug.set(entry.slug, id);
}

export function listLugandaSeries(): readonly LugandaSeries[] { return series; }
export function findLocalSeries(id: number): LugandaSeries | null { return byId.get(id) ?? null; }
export function localSeriesId(entry: LugandaSeries): number { return idBySlug.get(entry.slug) ?? 0; }

export function seriesCard(entry: LugandaSeries): MediaCardData {
  return {
    id: localSeriesId(entry), kind: "tv", title: entry.title, year: "", poster: entry.thumbnail,
    backdrop: null, rating: 0, overview: "", ...(entry.vj ? { lugandaVj: entry.vj } : {}), genreIds: [],
  };
}


export function hasLocalSeries(title: string): boolean {
  const key = normalizeMovieTitle(title);
  return series.some((s) => normalizeMovieTitle(s.title) === key);
}

export function searchLugandaSeries(query: string, limit = 24): MediaCardData[] {
  const q = normalizeMovieTitle(query);
  if (!q) return [];
  const words = q.split(" ");
  const scored: { entry: LugandaSeries; score: number }[] = [];
  for (const entry of series) {
    const title = normalizeMovieTitle(entry.title);
    const vj = normalizeMovieTitle(entry.vj);
    let score = 0;
    if (title === q) score = 100;
    else if (title.startsWith(q)) score = 80;
    else if (title.includes(q)) score = 60;
    else if (words.every((w) => title.includes(w) || vj.includes(w))) score = 40;
    if (score) scored.push({ entry, score });
  }
  return scored.sort((a, b) => b.score - a.score).slice(0, limit).map(({ entry }) => seriesCard(entry));
}
