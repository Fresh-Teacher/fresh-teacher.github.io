import { beforeEach, describe, expect, it , vi } from "vitest";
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

import { getVjIntent, searchLugandaCatalog, searchNonTranslatedCatalog } from "@/lib/freshflix/luganda-search";
import {
  FRESHFLIX_RECENT_SEARCH_KEY,
  readFreshflixRecentSearches,
  rememberFreshflixSearch,
  clearFreshflixRecentSearches,
} from "@/lib/freshflix/search-history";

describe("Fresh TV translated-catalog search", () => {
  it("finds a translated title despite a misspelling", () => {
    const matches = searchLugandaCatalog("dolitle", 10);
    expect(matches.some(({ movie }) => movie.title === "Dr. Dolittle 2")).toBe(true);
  });

  it("matches an incomplete title with prefix search", () => {
    const matches = searchLugandaCatalog("aveng", 10);
    expect(matches.some(({ movie }) => movie.title.startsWith("Avengers:"))).toBe(true);
  });

  it("does not assign ambiguous catalog VJ spellings to a different translator", () => {
    // The imported catalog now includes Junor, Juior and Junoir as well as Junior.
    expect(getVjIntent("junor")).toBeNull();
    expect(searchLugandaCatalog("junor", 16).some(({ movie }) => movie.vj === "VJ Junior")).toBe(true);
  });

  it("returns no matches for an empty query", () => {
    expect(searchLugandaCatalog(" the and of ")).toEqual([]);
  });
});

describe("Fresh TV recent searches", () => {
  beforeEach(() => localStorage.clear());

  it("deduplicates case-insensitively, trims and keeps the six newest queries", () => {
    for (const query of ["Action", "Horror", "VJ Emmy", "Comedy", "Sci-Fi", "Drama"]) rememberFreshflixSearch(query);
    rememberFreshflixSearch("  action  ");
    expect(readFreshflixRecentSearches()).toEqual(["action", "Drama", "Sci-Fi", "Comedy", "VJ Emmy", "Horror"]);
    expect(JSON.parse(localStorage.getItem(FRESHFLIX_RECENT_SEARCH_KEY) ?? "[]")).toHaveLength(6);
  });

  it("clears saved queries without affecting popular-search behavior", () => {
    rememberFreshflixSearch("VJ Junior");
    clearFreshflixRecentSearches();
    expect(readFreshflixRecentSearches()).toEqual([]);
  });
});

describe('Fresh TV original-language matching', () => {
  it.each(['Greenlnd Migration', 'Migration Greenland', 'Greenland 2: Migration'])('finds the real release for %s', query => {
    expect(searchNonTranslatedCatalog(query)[0]?.title).toBe('Greenland 2: Migration');
  });
  it('does not treat a different year as a typo', () => {
    expect(searchNonTranslatedCatalog('Greenland 2025')).toEqual([]);
  });
});
