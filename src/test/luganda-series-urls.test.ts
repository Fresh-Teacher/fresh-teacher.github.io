import { describe, expect, it, vi } from "vitest";
// Check retained series data without enabling the archive in the live app.
vi.mock("@/lib/freshflix/catalog-visibility", () => ({
  MAASOKULUTIMBE_ONLY: false,
  visibleMovieSources: <T,>(archived: readonly T[], imported: readonly T[]) => [...archived, ...imported],
}));
import { episodeUrl, listLugandaSeries } from "@/lib/freshflix/luganda-series";

const show = {
  template: "https://x/S {n}.mp4",
  seasons: [{ season: 1, episodes: 30 }, { season: 6, episodes: 4, template: "https://x/S Season 6- Episode {n}.mp4" }],
};

describe("episodeUrl", () => {
  it("numbers episodes cumulatively across seasons without their own naming", () => {
    expect(episodeUrl(show, 0, 30)).toBe("https://x/S 30.mp4");
  });
  it("uses a season's own naming with the episode number inside that season", () => {
    expect(episodeUrl(show, 1, 2)).toBe("https://x/S Season 6- Episode 2.mp4");
  });
  it("uses the exact source link even when a preceding season is absent", () => {
    const exact = { template: "https://x/guess-{n}.mp4", seasons: [{ season: 2, episodes: 2, urls: ["https://x/7.mp4", "https://x/8.mp4"] }] };
    expect(episodeUrl(exact, 0, 1)).toBe("https://x/7.mp4");
    expect(episodeUrl(exact, 0, 2)).toBe("https://x/8.mp4");
  });
  it("never guesses a missing exact link", () => {
    expect(episodeUrl({ template: "https://x/guess-{n}.mp4", seasons: [{ season: 1, episodes: 2, urls: ["https://x/1.mp4"] }] }, 0, 2)).toBe("");
  });
  it("keeps Slow Horses in six source seasons rather than the mislabeled season 1 and 6", () => {
    const slow = listLugandaSeries().find((s) => s.slug === "slow-horses-vj-junior");
    expect(slow?.seasons.map((s) => [s.season, s.episodes])).toEqual([[1, 6], [2, 6], [3, 6], [4, 6], [5, 6], [6, 4]]);
    if (!slow) throw new Error("Slow Horses is missing");
    const first = new URL(episodeUrl(slow, 1, 1));
    expect(first.searchParams.get("eps_id")).toBe("52579");
    expect(first.searchParams.get("file")).toBe("luganda/Slow Horses/Slow Horses 7 by Vj Junior.mp4");
  });
});
