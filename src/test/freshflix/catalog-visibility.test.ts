import { describe, expect, it, vi } from "vitest";
import archived from "@/data/freshflix/luganda-movies.json";
import archivedOriginal from "@/data/freshflix/non-translated-movies.json";
import archivedSeries from "@/data/freshflix/luganda-series.json";
import imported from "@/data/freshflix/maasokulutimbe-movies.json";
import { isVisibleMovieCard, MAASOKULUTIMBE_ONLY, visibleMovieSources } from "@/lib/freshflix/catalog-visibility";
import { findLocalMovie, findLugandaStreams, findNonTranslatedStreams, listNonTranslatedMovies, listTranslatedMovies, localMovieId } from "@/lib/freshflix/luganda-movies";
import { getAllCategories } from "@/lib/freshflix/categories";
import { listLugandaSeries } from "@/lib/freshflix/luganda-series";
import { getCategoryPage, getDetail, getExplorePage, getHome, getHomeMore, getSeriesList, searchLocalCatalog, searchMedia } from "@/lib/freshflix/movie-catalog";
import { searchLugandaCatalog } from "@/lib/freshflix/luganda-search";

describe("Restored full FreshFlix catalog", () => {
  it("exposes archived and imported movie sources together", () => {
    expect(MAASOKULUTIMBE_ONLY).toBe(false);
    expect(archived.length).toBeGreaterThan(4000);
    expect(archivedOriginal).toHaveLength(95);
    expect(listTranslatedMovies()).toHaveLength(archived.length + imported.translated.length);
    expect(listTranslatedMovies().some(movie => movie.href.includes("mobifliks"))).toBe(true);
    expect(listNonTranslatedMovies().some(movie => movie.href.includes("mobifliks"))).toBe(true);
    expect(listNonTranslatedMovies().length).toBeGreaterThan(archivedOriginal.length);
  });

  it("restores archived titles in search, stream lookup and direct IDs", () => {
    const old = archived.find(movie => movie.title === "Dr. Dolittle 2" && movie.year === 2001);
    if (!old) throw new Error("Missing archived sample");
    expect(findLugandaStreams(old.title, old.year).map(movie => movie.href)).toContain(old.href);
    expect(searchLugandaCatalog("Dr. Dolittle 2", 50).some(match => match.movie.href === old.href)).toBe(true);
    expect(findLocalMovie(localMovieId(old))).not.toBeNull();
    const original = archivedOriginal[0];
    if (!original) throw new Error("Missing archived original-language sample");
    expect(findNonTranslatedStreams(original.title, original.year).some(movie => movie.href === original.href)).toBe(true);
  });

  it("restores old series, remote categories and homepage shelves", async () => {
    expect(listLugandaSeries()).toHaveLength(archivedSeries.length);
    expect(getAllCategories().some(category => ["trailer", "featured", "genre"].includes(category.group))).toBe(true);
    const fetcher = vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("Provider unavailable"));
    try {
      const home = await getHome();
      const more = await getHomeMore();
      const rows = [...home.rows, ...more.rows];
      expect(rows.some(row => row.title === "Luganda Series" && row.items.length > 0)).toBe(true);
      expect(rows.some(row => row.title === "Luganda Translated" && row.items.length > 0)).toBe(true);
      const search = await searchMedia({ data: { q: "Dr. Dolittle 2" } });
      expect(search.some(card => card.kind === "movie" && card.title === "Dr. Dolittle 2")).toBe(true);
    } finally {
      fetcher.mockRestore();
    }
  });

  it("combines sources by default while retaining optional imported-only filtering", () => {
    expect(visibleMovieSources(["archive"], ["imported"])).toEqual(["archive", "imported"]);
    expect(visibleMovieSources(["archive"], ["imported"], true)).toEqual(["imported"]);
  });

  it("keeps archived, imported and remote saved cards visible", () => {
    expect(isVisibleMovieCard({ kind: "movie", id: 10808 })).toBe(true);
    expect(isVisibleMovieCard({ kind: "tv", id: -123 })).toBe(true);
    const old = archived[0];
    if (!old) throw new Error("Missing archived movie");
    expect(isVisibleMovieCard({ kind: "movie", id: localMovieId(old) })).toBe(true);
    for (const movie of [...imported.translated, ...imported.original]) {
      expect(isVisibleMovieCard({ kind: "movie", id: localMovieId(movie) })).toBe(true);
    }
  });

  it("keeps local browsing, search and details available across the full catalog", async () => {
    const localCategories = getAllCategories().filter(category => ["luganda", "vj", "translated-genre", "non-translated"].includes(category.group));
    expect(localCategories.length).toBeGreaterThan(0);
    const assertCard = async (card: { id: number; kind: "movie" | "tv" }) => {
      expect(card.kind).toBe("movie");
      const detail = await getDetail({ data: card });
      expect(detail.streams?.length).toBeGreaterThan(0);
      expect(detail.similar).toEqual([]);
    };
    for (const category of localCategories) {
      const page = await getCategoryPage({ data: { slug: category.slug, page: 1 } });
      expect(page).not.toBeNull();
      for (const card of page?.items ?? []) await assertCard(card);
    }
    const explore = await getExplorePage({ data: { page: 1 } });
    expect(explore.items.length).toBeGreaterThan(0);
    for (const card of explore.items) await assertCard(card);
    const local = await searchLocalCatalog({ data: { q: "Dr. Dolittle 2" } });
    expect(local.cards.some(card => card.title === "Dr. Dolittle 2")).toBe(true);
    for (const card of local.cards.filter(card => card.kind === "movie")) await assertCard(card);
    expect(await getSeriesList()).toHaveLength(archivedSeries.length);
  });

  it("allows remote movie bookmarks again instead of rejecting them as hidden", async () => {
    vi.stubEnv("TMDB_API_KEY", "test-key");
    const fetcher = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({
      id: 123,
      title: "Restored remote movie",
      release_date: "2001-01-01",
      videos: { results: [] },
      credits: { cast: [] },
      similar: { results: [] },
      genres: [],
    }), { status: 200, headers: { "Content-Type": "application/json" } }));
    try {
      const detail = await getDetail({ data: { kind: "movie", id: 123 } });
      expect(detail.title).toBe("Restored remote movie");
      expect(fetcher).toHaveBeenCalled();
    } finally {
      fetcher.mockRestore();
      vi.unstubAllEnvs();
    }
  });
});
