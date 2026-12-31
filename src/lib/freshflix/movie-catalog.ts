import { z } from "zod";
import { TtlCache } from "./ttl-cache";
import {
  localMovieId,
  findLocalMovie,
  findLugandaStreams,
  cleanLugandaTitle,
  getFeaturedLugandaCatalog,
  getRotatingVjPicks,
  getVjCatalog,
  getGenreCatalog,
  getNonTranslatedCatalog,
  findNonTranslatedStreams,
  rotationSeed,
  seededRandom,
  seededShuffle,
  splitByVj,
  listVjs,
  type LugandaMovie,
} from "./luganda-movies";
import { GENRES, getCategoryBySlug, trailerGenreTitle } from "./categories";
import { getVjIntent, localSearchCard, searchLugandaCatalog, searchNonTranslatedCatalog } from "./luganda-search";
import { dedupeAppend } from "./media-browsing";
import { findLocalSeries, hasLocalSeries, listLugandaSeries, searchLugandaSeries, seriesCard } from "./luganda-series";
import { FEED_PAGE_SIZE } from "./feed-config";
import { metadataImage } from "./catalog-metadata";
import { decorateDeep, withStreams } from "./card-decor";
import type { CardBadge, StreamInfo } from "./luganda-shared";
import type { LugandaSeries } from "./luganda-series";
import { MAASOKULUTIMBE_ONLY } from "./catalog-visibility";

export type MediaKind = "movie" | "tv";
export type MediaCardData = {
  id: number;
  kind: MediaKind;
  title: string;
  poster: string | null;
  backdrop: string | null;
  year: string;
  rating: number;
  voteCount?: number;
  overview: string;
  lugandaVj?: string;
  genreIds?: number[];
  popularity?: number;
  /** Attached server-side by card-decor so cards never read the catalog in the browser. */
  badge?: CardBadge;
  cardVj?: string | null;
  thumbnail?: string;
};
export type MediaDetail = MediaCardData & {
  director?: string;
  genres: string[];
  runtime: string;
  tagline: string;
  trailerKey: string | null;
  cast: { name: string; character: string; photo: string | null }[];
  similar: MediaCardData[];
  streams?: StreamInfo[];
  /** False when `streams` are original-language releases. */
  streamsTranslated?: boolean;
  /** Cloud provider identity; signed playback links never live in the catalog. */
  reelplexi?: { providerId: string; versions: import('./reelplexi').ReelplexiVersion[] };
  /** Local Luganda series: the full season list plus related series cards. */
  series?: { show: LugandaSeries; more: MediaCardData[]; others: MediaCardData[] };
};

const IMG = "https://image.tmdb.org/t/p/";

const responseCache = new TtlCache<any>(600_000, 600);

// Static hosting (GitHub Pages) has no server: it reads public catalog data through
// the published app's /api/public/movie-data proxy, which keeps the TMDB key server-side.
const MOVIE_DATA_ORIGIN = import.meta.env["VITE_MOVIE_DATA_ORIGIN"] as string | undefined;

async function tmdb(path: string, params: Record<string, string> = {}) {
  const cacheKey = JSON.stringify([path, Object.entries(params).sort(([a], [b]) => a.localeCompare(b))]);
  const cached = responseCache.get(cacheKey);
  if (cached !== undefined) return cached;
  let res: Response;
  if (MOVIE_DATA_ORIGIN) {
    const url = new URL("/api/public/movie-data", MOVIE_DATA_ORIGIN);
    url.searchParams.set("path", path);
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
    res = await fetch(url);
  } else {
    const key = typeof process === "undefined" ? undefined : process.env["TMDB_API_KEY"];
    if (!key) throw new Error("Movie data key is missing");
    const url = new URL(`https://api.themoviedb.org/3${path}`);
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
    const headers: Record<string, string> = { accept: "application/json" };
    if (key.length > 40) headers["Authorization"] = `Bearer ${key}`;
    else url.searchParams.set("api_key", key);
    res = await fetch(url, { headers });
  }
  if (!res.ok) throw new Error(`Movie data request failed (${res.status})`);
  const value = await res.json();
  responseCache.set(cacheKey, value);
  return value as any;
}

/** Same call shape as a server function ({ data }), validated the same way. */
function validated<I, R>(parse: (d: unknown) => I, run: (input: { data: I }) => Promise<R>) {
  return (input: { data: I }) => run({ data: parse(input.data) }).then(decorateDeep);
}

function toCard(r: any, fallback?: MediaKind): MediaCardData | null {
  const kind: MediaKind = r.media_type === "tv" || r.media_type === "movie" ? r.media_type : (fallback ?? "movie");
  if (r.media_type === "person") return null;
  return {
    id: r.id,
    kind,
    title: r.title ?? r.name ?? "Untitled",
    poster: r.poster_path ? `${IMG}w342${r.poster_path}` : null,
    backdrop: r.backdrop_path ? `${IMG}w780${r.backdrop_path}` : null,
    year: (r.release_date ?? r.first_air_date ?? "").slice(0, 4),
    rating: Math.round((r.vote_average ?? 0) * 10) / 10,
    overview: r.overview ?? "",
    popularity: r.popularity ?? 0,
    genreIds: r.genre_ids ?? (r.genres ?? []).map((genre: { id: number }) => genre.id),
  };
}
const cards = (list: any[], k?: MediaKind) =>
  list.map((r) => toCard(r, k)).filter((x): x is MediaCardData => !!x);

/** Browsing cards need no upstream metadata; keep each VJ release separate. */
function localCard(entry: LugandaMovie): MediaCardData {
  return localSearchCard(entry);
}

async function resolveLugandaBatch(entries: LugandaMovie[]): Promise<MediaCardData[]> {
  return dedupeAppend([], entries.map(localCard));
}

/** Popularity-led order with seeded jitter, so big titles lead but shelves rotate. */
export function rankByPopularity<T extends { popularity?: number; rating: number }>(items: T[], seed: number): T[] {
  const rand = seededRandom(seed);
  return items
    .map((item) => ({ item, score: Math.log1p(item.popularity ?? 0) + item.rating / 10 + rand() * 1.5 }))
    .sort((a, b) => b.score - a.score)
    .map(({ item }) => item);
}

/** TMDB-ordered shelves, keeping only titles with a local translated release. */
const TMDB_SHELVES: { title: string; path: string }[] = [
  { title: "Trending now", path: "/trending/movie/week" },
  { title: "Popular movies", path: "/movie/popular" },
  { title: "Now playing in cinemas", path: "/movie/now_playing" },
  { title: "Top rated films", path: "/movie/top_rated" },
];
const TMDB_SHELF_PAGES = 5;
const TMDB_SHELF_SIZE = 12;

export function matchTmdbToLocal(list: MediaCardData[], find: typeof findLugandaStreams, limit: number): MediaCardData[] {
  const out: MediaCardData[] = [];
  const seen = new Set<string>();
  for (const card of list) {
    const entry = find(card.title, card.year)[0];
    if (!entry) continue;
    const local = localCard(entry);
    const key = `${local.title}|${local.year}`.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ ...local, poster: card.poster ?? local.poster, backdrop: card.backdrop ?? local.backdrop,
      rating: card.rating, overview: card.overview, popularity: card.popularity ?? 0 });
    if (out.length >= limit) break;
  }
  return out;
}

async function buildTmdbShelves(): Promise<{ title: string; items: MediaCardData[] }[]> {
  if (MAASOKULUTIMBE_ONLY) return [];
  return Promise.all(TMDB_SHELVES.map(async ({ title, path }) => {
    try {
      const pages = await Promise.all(Array.from({ length: TMDB_SHELF_PAGES }, (_, i) =>
        tmdb(path, { page: String(i + 1) }).then((r) => cards(r.results ?? [], "movie")).catch(() => [] as MediaCardData[])));
      return { title, items: matchTmdbToLocal(pages.flat(), findLugandaStreams, TMDB_SHELF_SIZE) };
    } catch {
      return { title, items: [] };
    }
  }));
}

/** TMDB titles without a local release: shown only as trailers, in their own shelves. */
const TRAILER_LISTS: { title: string; path: string }[] = [
  { title: "Trending Trailers", path: "/trending/movie/week" },
  { title: "Popular Trailers", path: "/movie/popular" },
  { title: "Now Playing Trailers", path: "/movie/now_playing" },
  { title: "Coming Soon Trailers", path: "/movie/upcoming" },
  { title: "Top Rated Trailers", path: "/movie/top_rated" },
];
const TRAILER_PAGES = 2;

export function trailerOnly(list: MediaCardData[], find: typeof findLugandaStreams, limit: number): MediaCardData[] {
  const out: MediaCardData[] = [];
  const seen = new Set<number>();
  for (const card of list) {
    if (seen.has(card.id) || find(card.title, card.year).length) continue;
    seen.add(card.id);
    out.push(card);
    if (out.length >= limit) break;
  }
  return out;
}

async function trailerShelf(title: string, path: string, params: Record<string, string> = {}) {
  const pages = await Promise.all(Array.from({ length: TRAILER_PAGES }, (_, i) =>
    tmdb(path, { ...params, page: String(i + 1) }).then((r) => cards(r.results ?? [], "movie")).catch(() => [] as MediaCardData[])));
  return { title, items: trailerOnly(pages.flat(), findLugandaStreams, TMDB_SHELF_SIZE) };
}

async function buildTrailerShelves() {
  if (MAASOKULUTIMBE_ONLY) return [];
  return Promise.all([
    ...TRAILER_LISTS.map(({ title, path }) => trailerShelf(title, path)),
    ...GENRES.map(([name, genreId]) => trailerShelf(trailerGenreTitle(name), "/discover/movie", {
      with_genres: String(genreId), sort_by: "popularity.desc", include_adult: "false",
    })),
  ]);
}

function nonTranslatedRows() {
  return [
    { title: "Non-Translated Movies", items: getNonTranslatedCatalog(null, 0, 12).items.map(localCard) },
    ...GENRES.map(([name, genreId]) => ({ title: `Non-Translated ${name}`, items: getNonTranslatedCatalog(genreId, 0, 12).items.map(localCard) })),
  ];
}

type HomeData = { hero: MediaCardData | null; heroTrailer: string | null; rows: { title: string; items: MediaCardData[] }[]; vjs: ReturnType<typeof listVjs> };
const homeCache = new TtlCache<HomeData>(600_000, 2);

async function buildHome(): Promise<HomeData> {
  const seed = rotationSeed();
  const cached = homeCache.get(String(seed));
  if (cached) return cached;
  const vjs = listVjs();
  const tmdbRows = await buildTmdbShelves();
  const featured = await resolveLugandaBatch(getFeaturedLugandaCatalog(14, seed));
  const vjRows = await Promise.all(vjs.slice(0, PRIORITY_VJ_SHELVES).map(async (vj) => ({
    title: vj.name, items: await resolveLugandaBatch(getRotatingVjPicks(vj.name, 12, seed)),
  })));
  const genreRows = await Promise.all(GENRES.map(async ([name, genreId]) => ({
    title: `Translated ${name}`,
    items: await resolveLugandaBatch(getGenreCatalog(genreId, 0, 12).items),
  })));
  const trailerRows = await buildTrailerShelves();
  // Translated shelves first, then original-language releases, then TMDB trailers.
  const seriesRow = { title: "Luganda Series", items: seededShuffle([...listLugandaSeries()], seed).slice(0, 14).map(seriesCard) };
  const rows = [{ title: "Luganda Translated", items: featured }, seriesRow, ...tmdbRows, ...vjRows, ...genreRows, ...nonTranslatedRows(), ...trailerRows].filter((row) => row.items.length);
  const result = { hero: featured.find((movie) => movie.backdrop) ?? null, heroTrailer: null, rows, vjs };
  homeCache.set(String(seed), result);
  return result;
}

/** A finite homepage: four featured VJs plus bounded shelves for every local genre. */
const PRIORITY_VJ_SHELVES = 4;
function splitHomeRows(data: HomeData) {
  const keep = new Set(["Luganda Translated", "Luganda Series", ...TMDB_SHELVES.map((shelf) => shelf.title), ...data.vjs.slice(0, PRIORITY_VJ_SHELVES).map((vj) => vj.name)]);
  return {
    priority: data.rows.filter((row) => keep.has(row.title)),
    rest: data.rows.filter((row) => !keep.has(row.title)),
  };
}

async function buildPriorityHome(): Promise<HomeData> {
  const data = await buildHome();
  return { ...data, rows: splitHomeRows(data).priority };
}

export const getHome = (async () => decorateDeep(await buildPriorityHome()));

export const getHomeMore = (async () => {
  const data = await buildHome();
  return decorateDeep({ rows: splitHomeRows(data).rest });
});

export const getExplorePage = validated((d) => z.object({ page: z.number().int().min(1).max(500) }).parse(d), async ({ data }) => {
  const limit = FEED_PAGE_SIZE;
  const { items, hasMore } = getVjCatalog("all", (data.page - 1) * limit, limit);
  return { items: await resolveLugandaBatch(items), nextPage: hasMore && data.page < 500 ? data.page + 1 : null };
});

export const getVjMoviesPage = validated((d) =>
    z
      .object({
        vj: z.string().min(1).max(60),
        offset: z.number().int().min(0),
        limit: z.number().int().min(1).max(24).optional(),
      })
      .parse(d),
  async ({ data }) => {
    const limit = data.limit ?? 12;
    const { items: entries, hasMore, total } = getVjCatalog(data.vj, data.offset, limit);
    const items = await resolveLugandaBatch(entries);
    return {
      items,
      nextOffset: hasMore ? data.offset + limit : null,
      total,
    };
  });

export const getCategoryPage = validated((d) =>
    z
      .object({
        slug: z.string().min(1).max(80),
        page: z.number().int().min(1).max(500),
      })
      .parse(d),
  async ({ data }) => {
    const category = getCategoryBySlug(data.slug);
    if (!category) return null;
    const { source } = category;
    if (source.type === "luganda-genre") {
      const limit = FEED_PAGE_SIZE;
      const offset = (data.page - 1) * limit;
      const { items: entries, hasMore, total } = getGenreCatalog(source.genreId, offset, limit);
      const items = await resolveLugandaBatch(entries);
      return {
        slug: category.slug,
        title: category.title,
        description: category.description,
        total,
        items,
        nextPage: hasMore && data.page < 500 ? data.page + 1 : null,
      };
    }
    if (source.type === "non-translated") {
      const limit = FEED_PAGE_SIZE;
      const { items: entries, hasMore, total } = getNonTranslatedCatalog(source.genreId, (data.page - 1) * limit, limit);
      return { slug: category.slug, title: category.title, description: category.description, total,
        items: entries.map(localCard), nextPage: hasMore && data.page < 500 ? data.page + 1 : null };
    }
    if (source.type === "luganda-all" || source.type === "vj") {
      const limit = FEED_PAGE_SIZE;
      const offset = (data.page - 1) * limit;
      const vjKey = source.type === "luganda-all" ? "all" : source.vj;
      const { items: entries, hasMore, total } = getVjCatalog(vjKey, offset, limit);
      const items = await resolveLugandaBatch(entries);
      return {
        slug: category.slug,
        title: category.title,
        description: category.description,
        total,
        items,
        nextPage: hasMore && data.page < 500 ? data.page + 1 : null,
      };
    }
    // Static builds have no movie-data key; an empty first page keeps prerendering alive.
    const params = source.type === "tmdb-genre"
      ? { with_genres: String(source.genreId), sort_by: "popularity.desc", include_adult: "false", page: String(data.page) }
      : { page: String(data.page) };
    const r = await tmdb(source.type === "tmdb-genre" ? "/discover/movie" : source.path, params)
      .catch(() => ({ results: [], total_pages: 1, total_results: 0 }));
    const maxPage = Math.min(r.total_pages ?? 1, 500);
    const kind = source.type === "tmdb-genre" ? "movie" : source.kind;
    return {
      slug: category.slug,
      title: category.title,
      description: category.description,
      total: typeof r.total_results === "number" ? r.total_results : null,
      // Trailer collections never show titles that have a playable local release.
      items: category.group === "trailer" ? trailerOnly(cards(r.results ?? [], kind), findLugandaStreams, Infinity) : cards(r.results ?? [], kind),
      nextPage: data.page < maxPage ? data.page + 1 : null,
    };
  });

export const searchMedia = validated((d) => z.object({ q: z.string().max(100) }).parse(d), async ({ data }) => {
    const query = data.q.trim();
    if (!query) return [] as MediaCardData[];

    // Unified search: translated, original-language and TMDB results together.
    const localMatches = searchLugandaCatalog(query, 24);
    const translated = await resolveLugandaBatch(localMatches.map(({ movie }) => movie));
    const original = searchNonTranslatedCatalog(query, 24).map(localSearchCard);
    const series = searchLugandaSeries(query, 24);
    if (MAASOKULUTIMBE_ONLY) return [...translated, ...original];
    let remote: MediaCardData[] = [];
    try {
      const res = await tmdb("/search/multi", { query, include_adult: "false" });
      // Drop TMDB titles that already exist locally so each film appears once.
      remote = splitByVj(cards(res.results ?? [])).filter((m) =>
        m.kind !== "movie" ? !hasLocalSeries(m.title) : (!findLugandaStreams(m.title, m.year).length && !findNonTranslatedStreams(m.title, m.year).length));
    } catch {
      remote = [];
    }
    return [...translated, ...series, ...original, ...remote];
  });

function localDetail(id: number): MediaDetail {
  const entry = findLocalMovie(id);
  if (!entry) throw new Error("Movie is not in the local catalog");
  return {
    ...localCard(entry),
    ...(entry.director ? { director: entry.director } : {}),
    genres: entry.genres ?? GENRES.filter(([, genreId]) => entry.genreIds?.includes(genreId)).map(([name]) => name),
    runtime: entry.runtime ?? "", tagline: entry.tagline ?? "", trailerKey: entry.trailerKey ?? null,
    cast: (entry.cast ?? []).slice(0, 5).map((actor) => ({
      name: actor.name, character: actor.character ?? "", photo: metadataImage(actor.profile, "w185"),
    })),
    similar: [],
  };
}

/** Instant local-only detail (no TMDB), so local movie pages open without waiting on metadata. */
export const getLocalDetail = validated((d) => z.object({ id: z.number().int().max(-1) }).parse(d), async ({ data }) => withStreams(localDetail(data.id)));

export const getDetail = validated((d) => z.object({ kind: z.enum(["movie", "tv"]), id: z.number().int().refine((id) => id !== 0) }).parse(d), async ({ data }): Promise<MediaDetail> => {
    // The active imported collection uses local IDs. Old remote bookmarks must
    // not fetch metadata or expose remote recommendations during the outage.
    if (MAASOKULUTIMBE_ONLY && (data.id > 0 || data.kind !== "movie")) {
      throw new Error("Movie is temporarily hidden from FreshFlix");
    }
    if (data.id < 0) {
      if (data.kind !== "movie") {
        const show = findLocalSeries(data.id);
        if (!show) throw new Error("Series is not in the local catalog");
        const all = listLugandaSeries();
        const series = {
          show,
          more: all.filter((s) => s.slug !== show.slug && s.vj === show.vj).slice(0, 14).map(seriesCard),
          others: all.filter((s) => s.vj !== show.vj).slice(0, 14).map(seriesCard),
        };
        return { ...seriesCard(show), genres: [], runtime: "", tagline: "", trailerKey: null, cast: [], similar: [], series };
      }
      return withStreams(localDetail(data.id));
    }
    const r = await tmdb(`/${data.kind}/${data.id}`, { append_to_response: "videos,credits,similar" });
    const base = toCard(r, data.kind);
    if (!base) throw new Error("Movie or series is unavailable");
    const vids: any[] = r.videos?.results ?? [];
    const trailer =
      vids.find((v) => v.site === "YouTube" && v.type === "Trailer" && v.official) ??
      vids.find((v) => v.site === "YouTube" && v.type === "Trailer") ??
      vids.find((v) => v.site === "YouTube");
    const mins = r.runtime ?? r.episode_run_time?.[0];
    return withStreams({
      ...base,
      genres: (r.genres ?? []).map((g: any) => g.name),
      runtime: data.kind === "tv" ? `${r.number_of_seasons ?? 0} seasons` : mins ? `${Math.floor(mins / 60)}h ${mins % 60}m` : "",
      tagline: r.tagline ?? "",
      trailerKey: trailer?.key ?? null,
      cast: (r.credits?.cast ?? []).slice(0, 12).map((c: any) => ({
        name: c.name,
        character: c.character ?? "",
        photo: c.profile_path ? `${IMG}w185${c.profile_path}` : null,
      })),
      similar: cards(r.similar?.results ?? [], data.kind).slice(0, 12),
    });
  });

/** Local-only search (no TMDB), so typed queries show playable catalog matches at once. */
export const searchLocalCatalog = validated((d) => z.object({ q: z.string().max(100) }).parse(d), async ({ data }) => {
  const query = data.q.trim();
  if (!query) return { cards: [] as MediaCardData[], vjIntent: null as string | null };
  return {
    cards: [
      ...searchLugandaCatalog(query, 24).map(({ movie }) => localSearchCard(movie)),
      ...searchLugandaSeries(query, 24),
      ...searchNonTranslatedCatalog(query, 24).map(localSearchCard),
    ],
    vjIntent: getVjIntent(query),
  };
});

/** Every local Luganda series as a card, for the series index page. */
export const getSeriesList = (async () => decorateDeep(listLugandaSeries().map(seriesCard)));
