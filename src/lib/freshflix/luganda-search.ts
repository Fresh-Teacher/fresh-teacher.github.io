import MiniSearch from "minisearch";
import rawMovies from "@/data/freshflix/luganda-movies.json";
import {
  baseVjName,
  cleanLugandaTitle,
  listNonTranslatedMovies,
  localMovieId,
  type LugandaMovie,
} from "./luganda-movies";
import type { MediaCardData } from "./movie-catalog";
import type { MediaRow } from "./media-browsing";
import { getLugandaCardInfo, vjSlug } from "./luganda-movies";
import { metadataImage } from "./catalog-metadata";
import { createSearchRanker } from "../search-ranking";

const movies = rawMovies as LugandaMovie[];

type IndexedMovie = {
  id: number;
  title: string;
  vj: string;
  year: string;
};

export type LugandaSearchMatch = {
  movie: LugandaMovie;
  score: number;
  vjMatched: boolean;
};

const stopWords = new Set(["a", "an", "and", "by", "for", "in", "of", "the", "with"]);

export function movieSearchTokens(value: string): string[] {
  const normalized = value
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[_-]/g, " ")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return normalized.match(/[a-z0-9]+/g) ?? [];
}

let index: MiniSearch<IndexedMovie> | undefined;

function getIndex() {
  if (index) return index;
  index = new MiniSearch<IndexedMovie>({
    fields: ["title", "vj", "year"],
    tokenize: movieSearchTokens,
    processTerm: (term) => term,
  });
  index.addAll(
    movies.map((movie, id) => ({
      id,
      title: cleanLugandaTitle(movie.title),
      vj: baseVjName(movie.vj),
      year: String(movie.year),
    })),
  );
  return index;
}

/** Instant, forgiving matching over the translated catalog; no network is involved. */
export function searchLugandaCatalog(query: string, limit = 8): LugandaSearchMatch[] {
  const terms = movieSearchTokens(query).filter((term) => !stopWords.has(term));
  if (!terms.length) return [];
  const normalized = terms.join(" ");
  const options = {
    combineWith: "AND" as const,
    prefix: (term: string) => term.length >= 3 && !/^\d+$/.test(term),
    fuzzy: (term: string) => (term.length >= 5 && !/\d/.test(term) ? 0.2 : false),
    boost: { title: 3, vj: 2, year: 1 },
  };
  let matches = getIndex().search(normalized, options);
  // A multi-word query with one unknown word should still retain useful partial matches.
  if (!matches.length && terms.length > 1) {
    matches = getIndex().search(normalized, { ...options, combineWith: "OR" });
  }
  return matches.slice(0, Math.max(1, Math.min(limit, 50))).flatMap((match) => {
    const movie = movies[Number(match.id)];
    if (!movie) return [];
    const vjMatched = Object.values(match.match).some((fields) => fields.includes("vj"));
    return [{ movie, score: match.score, vjMatched }];
  });
}

/** Returns a translator only when a VJ field match points to one unambiguous name. */
export function getVjIntent(query: string): string | null {
  const names = new Set(
    searchLugandaCatalog(query, 16)
      .filter((match) => match.vjMatched)
      .map((match) => baseVjName(match.movie.vj)),
  );
  return names.size === 1 ? (names.values().next().value ?? null) : null;
}

/** Token match over original-language releases; every query word must appear in the title or year. */
export function searchNonTranslatedCatalog(query: string, limit = 24): LugandaMovie[] {
  const terms = movieSearchTokens(query).filter((term) => !stopWords.has(term));
  if (!terms.length) return [];
  const rank = createSearchRanker(terms.join(' '));
  return listNonTranslatedMovies()
    .flatMap(movie => {
      const score = rank(cleanLugandaTitle(movie.title), String(movie.year));
      return score === null ? [] : [{ movie, score }];
    })
    .sort((a, b) => a.score - b.score || a.movie.title.localeCompare(b.movie.title))
    .slice(0, limit).map(({ movie }) => movie);
}

/** Poster card for a local release, so search shows artwork before any network reply. */
export function localSearchCard(entry: LugandaMovie): MediaCardData {
  return {
    id: localMovieId(entry), kind: "movie", title: cleanLugandaTitle(entry.title),
    year: String(entry.year), poster: metadataImage(entry.poster, "w500") ?? entry.thumbnail ?? null,
    backdrop: metadataImage(entry.backdrop, "w1280"),
    rating: entry.rating ?? 0, overview: entry.overview ?? "",
    ...(entry.voteCount === undefined ? {} : { voteCount: entry.voteCount }),
    ...(entry.vj ? { lugandaVj: entry.vj } : {}), genreIds: entry.genreIds ?? [],
  };
}

/** Match the card's translation badge, including titles with only one VJ. */
export function searchResultGroups(items: MediaCardData[], vjIntent?: string | null): MediaRow[] {
  const translated: MediaCardData[] = [];
  const other: MediaCardData[] = [];
  for (const item of items) {
    const available = item.kind === "movie" && getLugandaCardInfo(item.title, item.year, item.lugandaVj).translated;
    (available ? translated : other).push(item);
  }
  if (vjIntent) {
    const wanted = vjSlug(baseVjName(vjIntent));
    const byVj = translated.filter((item) => {
      const info = getLugandaCardInfo(item.title, item.year, item.lugandaVj);
      return info.vj ? vjSlug(baseVjName(info.vj)) === wanted : false;
    });
    const selected = new Set(byVj);
    return [
      { title: `Translated by ${vjIntent}`, items: byVj },
      { title: "Translated movies", items: translated.filter((item) => !selected.has(item)) },
      { title: "Untranslated movies & trailers", items: other },
    ];
  }
  return [
    { title: "Translated movies", items: translated },
    { title: "Untranslated movies & trailers", items: other },
  ];
}

