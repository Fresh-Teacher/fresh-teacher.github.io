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

import { buildGroups } from "@/routes/freshflix.search";
import type { MediaCardData } from "@/lib/freshflix/movie-catalog";
import { findLocalMovie, findNonTranslatedStreams, findLugandaStreams, localMovieId } from "@/lib/freshflix/luganda-movies";
import { localSearchCard } from "@/lib/freshflix/luganda-search";

function card(id: number, kind: "movie" | "tv"): MediaCardData {
  return { id, kind, title: "Example", year: "2026", poster: null, backdrop: null, rating: 0, overview: "" };
}

describe("Search content separation", () => {
  it("preserves the original English release when a Luganda version exists", () => {
    const original = findNonTranslatedStreams("Disclosure Day", 2026)[0];
    const translated = findLugandaStreams("Disclosure Day", 2026)[0];
    if (!original || !translated) throw new Error("Expected both releases in the catalogs");
    const result = localSearchCard(original);
    expect(result.id).not.toBe(localMovieId(translated));
    expect(findLocalMovie(result.id)?.href).toBe(original.href);
    expect(buildGroups([result], null).find((group) => group.id === "non-translated")?.items).toEqual([result]);
  });
  it("keeps local series exclusively in the series group even with a VJ query", () => {
    const local = { ...card(-123, "tv"), lugandaVj: "VJ Junior" };
    const groups = buildGroups([local], "VJ Junior");
    expect(groups.find((group) => group.id === "series")?.items).toEqual([local]);
    expect(groups.filter((group) => group.id !== "series").flatMap((group) => group.items)).toEqual([]);
  });
  it("keeps TMDB movies and TV trailers exclusively in the trailer group", () => {
    const remote = [card(123, "tv"), card(124, "movie")];
    const groups = buildGroups(remote, null);
    expect(groups.find((group) => group.id === "trailers")?.items).toEqual(remote);
    expect(groups.filter((group) => group.id !== "trailers").flatMap((group) => group.items)).toEqual([]);
  });
});