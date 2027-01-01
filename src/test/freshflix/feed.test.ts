import { describe, expect, it } from "vitest";
import rawMovies from "@/data/freshflix/luganda-movies.json";
import { AUTO_PAGE_LIMIT, canAutoLoadPage, exploreQuery, FEED_PAGE_SIZE, SCROLL_PREFETCH_MARGIN, validateFeedSearch } from "@/lib/freshflix/feed";

 describe("Infinite feed loading rules", () => {
  it("uses 24-title local batches", () => {
    expect(FEED_PAGE_SIZE).toBe(24);
  });

  it('starts discovery at the first catalog batch so no unseen movies are skipped', () => {
    expect(exploreQuery.initialPageParam).toBe(1);
  });

  it("prefetches 1000 pixels before the feed ends", () => {
    expect(SCROLL_PREFETCH_MARGIN).toBe(1000);
  });

  it("automatically loads category pages two and three, then stops", () => {
    expect(AUTO_PAGE_LIMIT).toBe(3);
    expect(canAutoLoadPage(1, 1)).toBe(true);
    expect(canAutoLoadPage(1, 2)).toBe(true);
    expect(canAutoLoadPage(1, 3)).toBe(false);
    expect(canAutoLoadPage(1, 4)).toBe(false);
  });

  it("automatically loads explore pages two and three, then stops", () => {
    expect(canAutoLoadPage(2, 1)).toBe(true);
    expect(canAutoLoadPage(2, 2)).toBe(false);
  });

  it("keeps loaded depth in the URL for refresh and back navigation", () => {
    expect(validateFeedSearch({ page: "4" })).toEqual({ page: 4 });
    expect(validateFeedSearch({ page: "invalid" })).toEqual({ page: 1 });
  });

  it("stores a genre array on every local release", () => {
    expect(rawMovies.length).toBeGreaterThan(4000);
    expect(rawMovies.every((movie) => Array.isArray(movie.genreIds))).toBe(true);
  });
});
