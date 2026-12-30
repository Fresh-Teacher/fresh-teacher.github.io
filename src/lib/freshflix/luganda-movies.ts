import rawMovies from "@/data/freshflix/luganda-movies.json";
import rawNonTranslated from "@/data/freshflix/non-translated-movies.json";
import importedMovies from "@/data/freshflix/maasokulutimbe-movies.json";
import { visibleMovieSources } from "./catalog-visibility";
import { TtlCache } from "./ttl-cache";
import { metadataImage, type CatalogMetadata } from "./catalog-metadata";
import {
  baseVjName, cleanLugandaTitle, normalizeMovieTitle, partNumber, vjSlug,
  type CardBadge, type LugandaCardInfo,
} from "./luganda-shared";

export type LugandaMovie = CatalogMetadata & {
  title: string;
  year: number;
  vj: string;
  href: string;
  thumbnail?: string | null;
  genreIds?: number[];
};

export type VjSummary = {
  name: string;
  count: number;
};

const movies: LugandaMovie[] = (visibleMovieSources(rawMovies as LugandaMovie[], importedMovies.translated as LugandaMovie[])).map((entry) => ({
  ...entry, thumbnail: metadataImage(entry.thumbnail, "w500"),
}));

/** Original-language releases: same shape as translated entries, with no VJ. */
export type NonTranslatedMovie = Omit<LugandaMovie, "vj"> & { vj?: string };
const nonTranslated: LugandaMovie[] = visibleMovieSources(rawNonTranslated as NonTranslatedMovie[], importedMovies.original as NonTranslatedMovie[])
  .filter((entry) => entry && entry.title && entry.href)
  .map((entry) => ({ ...entry, vj: "", thumbnail: metadataImage(entry.thumbnail, "w500") }));

export { cleanLugandaTitle, normalizeMovieTitle, vjSlug, baseVjName };
export type { CardBadge, LugandaCardInfo };

function entryWithPartLabel(entry: LugandaMovie): LugandaMovie {
  const part = partNumber(entry.title);
  if (!part) return entry;
  return { ...entry, vj: `${entry.vj} · Part ${part}` };
}

const indexByTitle = new Map<string, LugandaMovie[]>();
const entriesWithKey: { key: string; entry: LugandaMovie }[] = [];
for (const entry of movies) {
  const key = normalizeMovieTitle(entry.title);
  if (!key) continue;
  const list = indexByTitle.get(key);
  if (list) list.push(entry);
  else indexByTitle.set(key, [entry]);
  entriesWithKey.push({ key, entry });
}

function dedupeStreams(list: LugandaMovie[]): LugandaMovie[] {
  const seen = new Set<string>();
  const out: LugandaMovie[] = [];
  for (const item of list) {
    if (seen.has(item.href)) continue;
    seen.add(item.href);
    out.push(entryWithPartLabel(item));
  }
  return out;
}

const streamCache = new TtlCache<LugandaMovie[]>(3_600_000, 3000);
const cardInfoCache = new TtlCache<LugandaCardInfo>(3_600_000, 3000);

export function findLugandaStreams(title: string, year?: string | number | null): LugandaMovie[] {
  const key = JSON.stringify([normalizeMovieTitle(title), year == null ? "" : String(year)]);
  const cached = streamCache.get(key);
  if (cached) return cached;
  const result = matchLugandaStreams(title, year);
  streamCache.set(key, result);
  return result;
}

export function getLugandaThumbnail(title: string, year?: string | number | null): string | null {
  return findLugandaStreams(title, year).find((entry) => entry.thumbnail)?.thumbnail ?? null;
}

function matchLugandaStreams(
  title: string,
  year?: string | number | null,
): LugandaMovie[] {
  const norm = normalizeMovieTitle(title);
  if (!norm) return [];
  const parsedYear = typeof year === "number" ? year : Number.parseInt(year ?? "", 10);
  const candidates = indexByTitle.get(norm);

  if (candidates && candidates.length > 0) {
    if (!Number.isFinite(parsedYear)) return dedupeStreams(candidates);
    const exact = candidates.filter((m) => m.year === parsedYear);
    if (exact.length > 0) return dedupeStreams(exact);
    const near = candidates.filter((m) => Math.abs(m.year - parsedYear) <= 1);
    if (near.length > 0) return dedupeStreams(near);
    return [];
  }

  if (!Number.isFinite(parsedYear)) return [];
  const prefixMatches = entriesWithKey
    .filter(
      ({ key, entry }) =>
        key.length >= 6 &&
        Math.abs(entry.year - parsedYear) <= 1 &&
        (norm.startsWith(`${key} `) || key.startsWith(`${norm} `)),
    )
    .map(({ entry }) => entry);
  return dedupeStreams(prefixMatches);
}

export function getLugandaCardInfo(
  title: string,
  year?: string | number | null,
  preferredVj?: string,
): LugandaCardInfo {
  const key = JSON.stringify([title, year == null ? "" : String(year), preferredVj]);
  const cached = cardInfoCache.get(key);
  if (cached) return cached;
  const result = computeCardInfo(title, year, preferredVj);
  cardInfoCache.set(key, result);
  return result;
}

function computeCardInfo(title: string, year?: string | number | null, preferredVj?: string): LugandaCardInfo {
  const rawVj = preferredVj ?? findLugandaStreams(title, year)[0]?.vj;
  if (!rawVj) return { translated: false, vj: null };
  const vj = rawVj.replace(/\s*·\s*Part\s*\d+$/i, "").trim();
  if (!vj || vj === "Luganda Translated") return { translated: true, vj: null };
  return { translated: true, vj };
}

export function getLugandaBadgeLabel(
  title: string,
  year?: string | number | null,
  preferredVj?: string,
): string | null {
  const info = getLugandaCardInfo(title, year, preferredVj);
  if (!info.translated) return null;
  return info.vj ? `Translated · ${info.vj}` : "Translated";
}

export function catalogKey(entry: Pick<LugandaMovie, "title" | "year">): string {
  return `${normalizeMovieTitle(entry.title)}-${entry.year}`;
}

// Negative IDs reserve a separate namespace from TMDB's positive movie IDs.
// Hash the title/year rather than its position so catalog reordering preserves links.
const localIds = new Map<string, number>();
const localEntries = new Map<number, LugandaMovie>();
for (const entry of [...movies, ...nonTranslated]) {
  const key = `${entry.vj === "" ? "original-" : ""}${catalogKey(entry)}`;
  if (localIds.has(key)) continue;
  let hash = 2166136261;
  for (const char of key) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619) >>> 0;
  let id = -(hash || 1);
  while (localEntries.has(id)) id -= 1;
  localIds.set(key, id);
  localEntries.set(id, entry);
}

export function localMovieId(entry: Pick<LugandaMovie, "title" | "year"> & { vj?: string }): number {
  const id = localIds.get(`${entry.vj === "" ? "original-" : ""}${catalogKey(entry)}`);
  if (id === undefined) throw new Error("Movie is not in the local catalog");
  return id;
}

export function findLocalMovie(id: number): LugandaMovie | null {
  return localEntries.get(id) ?? null;
}


/** One release = one movie voiced by one VJ; the same movie by two VJs is two releases. */
export function releaseCatalogKey(entry: Pick<LugandaMovie, "title" | "year" | "vj">): string {
  return `${catalogKey(entry)}-${vjSlug(baseVjName(entry.vj))}`;
}

/** Splits a movie card into one card per VJ release, so each translation is its own result. */
export function splitByVj<T extends { kind: string; title: string; year: string; lugandaVj?: string }>(list: T[]): T[] {
  return list.flatMap((card) => {
    if (card.kind !== "movie" || card.lugandaVj) return [card];
    const vjs = [...new Set(findLugandaStreams(card.title, card.year).map((s) => baseVjName(s.vj)))];
    return vjs.length > 1 ? vjs.map((vj) => ({ ...card, lugandaVj: vj })) : [card];
  });
}

function uniqueSorted(list: LugandaMovie[], excludeKeys?: Set<string>): LugandaMovie[] {
  const sorted = [...list].sort((a, b) => b.year - a.year || a.title.localeCompare(b.title));
  const seen = new Set<string>(excludeKeys);
  const out: LugandaMovie[] = [];
  for (const item of sorted) {
    const key = releaseCatalogKey(item);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }
  return out;
}

function computeVjs(): VjSummary[] {
  const byVj = new Map<string, Set<string>>();
  for (const entry of movies) {
    if (!entry.vj || entry.vj === "Luganda Translated") continue;
    const key = catalogKey(entry);
    let set = byVj.get(entry.vj);
    if (!set) {
      set = new Set();
      byVj.set(entry.vj, set);
    }
    set.add(key);
  }
  return [...byVj.entries()]
    .filter(([, keys]) => keys.size > 0)
    .map(([name, keys]) => ({ name, count: keys.size }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

const vjSummaries = computeVjs();
const sortedCatalog = new Map<string, LugandaMovie[]>([
  ["all", uniqueSorted(movies)],
  ...vjSummaries.map((vj): [string, LugandaMovie[]] => [vj.name, uniqueSorted(movies.filter((m) => m.vj === vj.name))]),
]);
export function listVjs(): VjSummary[] { return vjSummaries; }

/** Deterministic PRNG so one rotation window serves the same picks everywhere. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seededShuffle<T>(list: T[], seed: number): T[] {
  const rand = seededRandom(seed);
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j] as T, out[i] as T];
  }
  return out;
}

/** Changes every few hours so the homepage rotates without flickering on each visit. */
export function rotationSeed(now = Date.now(), hours = 3): number {
  return Math.floor(now / (hours * 3_600_000));
}

/** A rotating pick of a VJ's titles, drawn from its newest pool of releases. */
export function getRotatingVjPicks(vj: string, count: number, seed: number, pool = 40): LugandaMovie[] {
  const unique = sortedCatalog.get(vj) ?? [];
  return seededShuffle(unique.slice(0, pool), seed + vj.length * 7919).slice(0, count);
}

export function getFeaturedLugandaCatalog(limit: number, seed?: number): LugandaMovie[] {
  const queues = listVjs()
    .slice(0, 6)
    .map((v) => {
      const list = [...(sortedCatalog.get(v.name) ?? [])];
      return seed === undefined ? list : seededShuffle(list.slice(0, 40), seed + v.name.length);
    });
  const seen = new Set<string>();
  const out: LugandaMovie[] = [];
  let round = 0;
  while (out.length < limit) {
    let added = false;
    for (const q of queues) {
      while (round < q.length) {
        const item = q[round];
        if (!item) break;
        const key = releaseCatalogKey(item);
        if (!seen.has(key)) {
          seen.add(key);
          out.push(item);
          added = true;
          break;
        }
        q.splice(round, 1);
      }
      if (out.length >= limit) break;
    }
    if (!added) break;
    round += 1;
  }
  return out;
}

export function getVjCatalog(
  vj: string,
  offset: number,
  limit: number,
  excludeKeys?: Set<string>,
): { items: LugandaMovie[]; hasMore: boolean; total: number } {
  const sorted = sortedCatalog.get(vj) ?? [];
  const unique = excludeKeys?.size ? sorted.filter((entry) => !excludeKeys.has(releaseCatalogKey(entry))) : sorted;
  const items = unique.slice(offset, offset + limit);
  return { items, hasMore: offset + limit < unique.length, total: unique.length };
}

const genreCatalog = new Map<number, LugandaMovie[]>();
for (const entry of sortedCatalog.get("all") ?? []) {
  for (const genreId of entry.genreIds ?? []) {
    const list = genreCatalog.get(genreId);
    if (list) list.push(entry);
    else genreCatalog.set(genreId, [entry]);
  }
}

/** Pre-indexed genre membership: paging is a local array slice with no metadata request. */
export function getGenreCatalog(
  genreId: number,
  offset: number,
  limit: number,
): { items: LugandaMovie[]; hasMore: boolean; total: number } {
  const sorted = genreCatalog.get(genreId) ?? [];
  const items = sorted.slice(offset, offset + limit);
  return { items, hasMore: offset + limit < sorted.length, total: sorted.length };
}

const nonTranslatedSorted = uniqueSorted(nonTranslated);

/** Original-language releases, newest first; a genre id narrows the list. */
export function getNonTranslatedCatalog(genreId: number | null, offset: number, limit: number): { items: LugandaMovie[]; hasMore: boolean; total: number } {
  const list = genreId == null ? nonTranslatedSorted : nonTranslatedSorted.filter((entry) => entry.genreIds?.includes(genreId));
  return { items: list.slice(offset, offset + limit), hasMore: offset + limit < list.length, total: list.length };
}

/** Playable original-language streams for a title, used when no translation exists. */
export function findNonTranslatedStreams(title: string, year?: string | number | null): LugandaMovie[] {
  const key = normalizeMovieTitle(title);
  const y = year == null ? "" : String(year);
  return nonTranslated.filter((entry) => normalizeMovieTitle(entry.title) === key && (!y || String(entry.year) === y));
}

export function cardBadge(m: { id: number; kind: string; title: string; year: string; lugandaVj?: string }): CardBadge {
  if (m.kind === "movie" && findLocalMovie(m.id)?.vj === "") return "non-translated";
  if (m.kind === "movie" && getLugandaCardInfo(m.title, m.year, m.lugandaVj).translated) return "translated";
  // Negative TV IDs are local Luganda series.
  if (m.kind === "tv" && m.id < 0) return "translated";
  return m.id < 0 ? "non-translated" : "trailer";
}

/** All original-language releases, for local search. */
export function listNonTranslatedMovies(): readonly LugandaMovie[] { return nonTranslatedSorted; }

/** Shared by search and browsing so newly imported releases appear on both paths. */
export function listTranslatedMovies(): readonly LugandaMovie[] { return movies; }

/** The browser-side category summary; must equal src/data/freshflix/catalog-summary.json. */
export function buildCatalogSummary(): { translatedTotal: number; vjs: VjSummary[] } {
  return { translatedTotal: getVjCatalog("all", 0, 1).total, vjs: listVjs() };
}
