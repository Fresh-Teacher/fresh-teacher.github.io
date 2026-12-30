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

import { mediaKey } from "@/lib/freshflix/media-browsing";
import { searchResultGroups } from "@/lib/freshflix/luganda-search";
import type { MediaCardData } from "@/lib/freshflix/movie-catalog";

const movie = (id: number, title: string, year: string): MediaCardData => ({
  id, title, year, kind: "movie", poster: null, backdrop: null, rating: 0, overview: "",
});

describe("Search result categories", () => {
  it("puts translated movies first even when the original search ranks them last", () => {
    const groups = searchResultGroups([movie(1, "No catalog match", "2026"), movie(2, "Dr. Dolittle 2", "2001")]);
    expect(groups.map(group => group.items.map(item => item.id))).toEqual([[2], [1]]);
  });

  it("recognizes a single-VJ translation without an explicit VJ on the card", () => {
    expect(searchResultGroups([movie(2, "Dr. Dolittle 2", "2001")])[0]?.items.map(item => item.id)).toEqual([2]);
  });

  it("keeps unmatched titles available in the untranslated and trailer section", () => {
    const groups = searchResultGroups([movie(3, "No catalog match", "2026")]);
    expect(groups[0]?.items).toEqual([]);
    expect(groups[1]?.items.map(item => item.id)).toEqual([3]);
  });

  it("does not classify an untranslated remake or series as a translated movie", () => {
    const groups = searchResultGroups([movie(4, "Dr. Dolittle 2", "2026"), { ...movie(5, "Dr. Dolittle 2", "2001"), kind: "tv" }]);
    expect(groups.map(group => group.items.map(item => item.id))).toEqual([[], [4, 5]]);
  });

  it("preserves separate VJ releases and their selected-VJ identity", () => {
    const base = movie(6, "Dr. Dolittle 2", "2001");
    const groups = searchResultGroups([{ ...base, lugandaVj: "VJ Junior" }, { ...base, lugandaVj: "VJ Emmy" }]);
    expect(groups[0]?.items.map(mediaKey)).toEqual(["movie-6-vj-junior", "movie-6-vj-emmy"]);
    expect(groups[1]?.items).toEqual([]);
  });

  it("puts the requested VJ in a separate group without duplicating releases", () => {
    const base = movie(6, "Dr. Dolittle 2", "2001");
    const groups = searchResultGroups([
      { ...base, lugandaVj: "VJ Emmy" },
      { ...base, id: 7, title: "Avengers: Endgame", year: "2019", lugandaVj: "VJ Junior" },
      movie(8, "No catalog match", "2026"),
    ], "VJ Emmy");
    expect(groups.map(group => group.title)).toEqual(["Translated by VJ Emmy", "Translated movies", "Untranslated movies & trailers"]);
    expect(groups.map(group => group.items.map(item => item.id))).toEqual([[6], [7], [8]]);
  });

  it("retains an empty translated category when there are no search matches", () => {
    expect(searchResultGroups([]).map(group => group.items)).toEqual([[], []]);
  });
});