import { describe, expect, it , vi } from "vitest";
// Retained archive behavior is tested independently of the live outage catalog.
// catalog-visibility/imported-catalog tests exercise the real imported-only mode.
vi.mock("@/lib/freshflix/catalog-visibility", () => ({
  MAASOKULUTIMBE_ONLY: false,
  visibleMovieSources: <T,>(archived: readonly T[], imported: readonly T[]) => [...archived, ...imported],
}));
vi.mock("@/data/freshflix/maasokulutimbe-movies.json", () => ({ default: { translated: [], original: [] } }));
vi.mock("@/data/freshflix/catalog-summary.json", async () => {
  const { buildCatalogSummary } = await import("@/lib/freshflix/luganda-movies");
  return { default: buildCatalogSummary() };
});

import { catalogKey, getVjCatalog, listVjs, listTranslatedMovies, releaseCatalogKey, splitByVj } from "@/lib/freshflix/luganda-movies";
import { GENRES, getAllCategories, getCategoryBySlug } from "@/lib/freshflix/categories";
import { homeRows } from "@/lib/freshflix/media-browsing";
import type { MediaCardData } from "@/lib/freshflix/tmdb.functions";

describe("Expanded home categories", () => {
  it("counts every VJ's release of a movie separately, including movies without a named VJ", () => {
    const releases = new Set(listTranslatedMovies().map(releaseCatalogKey));
    expect(releases.size).toBeGreaterThan(new Set(listTranslatedMovies().map(catalogKey)).size);
    expect(getCategoryBySlug("luganda-translated")?.count).toBe(releases.size);
    expect(getVjCatalog("all", 0, 1).total).toBe(releases.size);
  });
  it("lists a movie voiced by two VJs as two separate catalog entries", () => {
    const all = getVjCatalog("all", 0, Number.MAX_SAFE_INTEGER).items;
    const evilDead = all.filter((m) => catalogKey(m) === catalogKey({ title: "Evil Dead Rise", year: 2023 }));
    expect(evilDead.length).toBeGreaterThan(1);
    expect(new Set(evilDead.map((m) => m.vj)).size).toBe(evilDead.length);
    expect(evilDead.map((m) => m.vj)).toContain("VJ Emmy");
  });
  it("splits a search result into one card per VJ and leaves single-VJ and untranslated movies alone", () => {
    const card = (title: string, year: string, kind = "movie") => ({ kind, title, year });
    const split = splitByVj([card("Evil Dead Rise", "2023"), card("Dr. Dolittle 2", "2001"), card("Sample Untranslated Movie", "2026"), card("Evil Dead Rise", "2023", "tv")]);
    const evilDead = split.filter((c) => c.title === "Evil Dead Rise" && c.kind === "movie") as { lugandaVj?: string }[];
    expect(evilDead.length).toBeGreaterThan(1);
    expect(new Set(evilDead.map((c) => c.lugandaVj)).size).toBe(evilDead.length);
    expect(split).toHaveLength(evilDead.length + 3);
  });
  it("includes every named VJ, even VJs with one translated movie", () => {
    const names = [...new Set(listTranslatedMovies().map((m) => m.vj))].filter((name) => name !== "Luganda Translated").sort();
    expect(listVjs().map((vj) => vj.name).sort()).toEqual(names);
    expect(listVjs().find((vj) => vj.name === "VJ Shao")?.count).toBeGreaterThanOrEqual(1);
    expect(getAllCategories().filter((c) => c.group === "vj").map((c) => c.title).sort()).toEqual(names);
  });
  it("puts every translated genre after VJs and before TMDB lists and genres", () => {
    const categories = getAllCategories();
    const translated = categories.filter((c) => c.source.type === "luganda-genre");
    expect(translated.map((c) => c.source.type === "luganda-genre" ? c.source.genreId : null)).toEqual(GENRES.map(([, id]) => id));
    expect(categories.findIndex((c) => c.group === "translated-genre")).toBe(1 + listVjs().length);
    const translatedEnd = 1 + listVjs().length + GENRES.length;
    expect(categories.findIndex((c) => c.group === "non-translated")).toBe(translatedEnd);
    expect(categories.findIndex((c) => c.group === "trailer")).toBe(translatedEnd + 1 + GENRES.length);
    expect(getCategoryBySlug("action-trailers")?.source).toEqual({ type: "tmdb-genre", genreId: 28 });
    expect(getCategoryBySlug("translated-action-movies")?.source).toEqual({ type: "luganda-genre", genreId: 28 });
    expect(["coming-soon", "trending-now", "now-playing-in-cinemas", "popular-movies", "top-rated-films"].every((slug) => getCategoryBySlug(slug)?.source.type === "tmdb-list")).toBe(true);
  });
  it("does not erase a small VJ or genre shelf when another collection shares its movie", () => {
    const card: MediaCardData = { id: 1, kind: "movie", title: "Shared", poster: null, backdrop: null, year: "2026", rating: 7, overview: "" };
    const rows = homeRows([
      { title: "Luganda Translated", items: [card, card] },
      { title: "VJ Shao", items: [card, card] },
      { title: "Translated Action Movies", items: [card, card] },
      { title: "Coming soon", items: [card, card] },
    ]);
    expect(rows.map((row) => row.items.length)).toEqual([1, 1, 1, 1]);
  });
});