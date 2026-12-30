import { afterEach, describe, expect, it } from "vitest";
import { addRecentGame, clearRecentGames, getRecentGames, recordRecentGame, removeRecentGame, type RecentGame } from "@/lib/games/recent-games";

const game = (slug: string) => ({ slug, title: slug, category: "Puzzle", thumbnail: null });
afterEach(clearRecentGames);

describe("visit-only recent games", () => {
  it("places the newest game first", () => {
    const items = addRecentGame(addRecentGame([], game("first"), 1), game("second"), 2);
    expect(items.map(item => item.slug)).toEqual(["second", "first"]);
  });
  it("moves a replay to the front without a duplicate", () => {
    const items = addRecentGame(addRecentGame(addRecentGame([], game("first"), 1), game("second"), 2), game("first"), 3);
    expect(items.map(item => item.slug)).toEqual(["first", "second"]);
    expect(items[0]?.playedAt).toBe(3);
  });
  it("retains at most 24 games", () => {
    let items: RecentGame[] = [];
    for (let index = 0; index < 30; index++) items = addRecentGame(items, game(`game-${index}`), index);
    expect(items).toHaveLength(24);
    expect(items.at(-1)?.slug).toBe("game-6");
  });
  it("removes only the requested game", () => {
    recordRecentGame(game("first")); recordRecentGame(game("second"));
    removeRecentGame("first");
    expect(getRecentGames().map(item => item.slug)).toEqual(["second"]);
  });
  it("clears every recent game", () => {
    recordRecentGame(game("first")); clearRecentGames();
    expect(getRecentGames()).toEqual([]);
  });
});