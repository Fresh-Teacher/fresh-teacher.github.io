import { describe, expect, it } from "vitest";
import { canSearchRemote, HOME_SHELF_BATCH, posterSrcSet, REMOTE_SEARCH_DELAY_MS } from "@/lib/freshflix/data-saving";

describe("Mobile data policy", () => {
  it("caps TMDB posters at 185 and 342 pixels", () => {
    expect(posterSrcSet("https://image.tmdb.org/t/p/w780/poster.jpg")).toBe("https://image.tmdb.org/t/p/w185/poster.jpg 185w, https://image.tmdb.org/t/p/w342/poster.jpg 342w");
    expect(posterSrcSet("/local-media/movies/poster.webp")).toBeUndefined();
  });
  it("requires at least two trimmed characters for remote search", () => {
    expect(canSearchRemote(" a ")).toBe(false);
    expect(canSearchRemote("ab")).toBe(true);
    expect(canSearchRemote("")).toBe(false);
  });
  it("waits 400 milliseconds before remote search", () => {
    expect(REMOTE_SEARCH_DELAY_MS).toBe(400);
  });
  it("mounts extra homepage shelves two at a time", () => {
    expect(HOME_SHELF_BATCH).toBe(2);
  });
});