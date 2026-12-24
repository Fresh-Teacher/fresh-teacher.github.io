import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { canEmbedGame, getGameFrameUrl, GAME_FRAME_SANDBOX } from "@/lib/games/game-embed";
import type { Game } from "@/lib/games/games";

describe("in-site game sources", () => {
  it("provides an eligible game's frame URL immediately without a play action", () => {
    const embedUrl = "https://macvg-games.github.io/strategy-games/a-dark-room/";
    expect(getGameFrameUrl({ provider: "MacVG", embedUrl })).toBe(embedUrl);
    expect(getGameFrameUrl({ provider: "GameMonetize", embedUrl: "https://html5.gamemonetize.co/game/" })).toBe("https://html5.gamemonetize.co/game/");
  });
  it("does not auto-load missing or ineligible game sources", () => {
    expect(getGameFrameUrl({ provider: "MacVG", embedUrl: null })).toBeNull();
    expect(getGameFrameUrl({ provider: "MacVG", embedUrl: "https://example.com/game/" })).toBeNull();
  });
  it("accepts only the selected HTTPS feed embed hosts", () => {
    expect(canEmbedGame({ provider: "GameMonetize", embedUrl: "https://html5.gamemonetize.co/game/" })).toBe(true);
    expect(canEmbedGame({ provider: "GameMonetize", embedUrl: "https://html5.gamemonetize.com/game/" })).toBe(true);
    for (const embedUrl of [null, "invalid", "http://html5.gamemonetize.co/game/", "https://example.com/game/", "https://html5.gamemonetize.co.evil.test/game/", "https://user:pass@html5.gamemonetize.co/game/"]) {
      expect(canEmbedGame({ provider: "GameMonetize", embedUrl })).toBe(false);
    }
  });
  it("rejects old sources even if a URL is otherwise allowed", () => {
    expect(canEmbedGame({ provider: "GameDistribution", embedUrl: "https://html5.gamemonetize.co/game/" })).toBe(false);
    expect(canEmbedGame({ provider: "Playgama", embedUrl: "https://playgama.com/export/game/test" })).toBe(false);
  });
  it("never permits a game to open popups or navigate the top page", () => {
    const tokens = GAME_FRAME_SANDBOX.split(" ");
    expect(tokens).toContain("allow-scripts");
    for (const token of ["allow-popups", "allow-popups-to-escape-sandbox", "allow-top-navigation", "allow-top-navigation-by-user-activation"]) expect(tokens).not.toContain(token);
  });
  it("keeps every JSON game on an eligible source with no curated entries", () => {
    let count = 0;
    for (const filename of readdirSync("public/fresh-games/data/games")) {
      const shard = JSON.parse(readFileSync(`public/fresh-games/data/games/${filename}`, "utf8")) as Record<string, Game>;
      for (const game of Object.values(shard)) {
        expect(canEmbedGame(game)).toBe(true);
        count++;
      }
    }
    expect(count).toBe(39596);
  });
  it("allows only exact MacVG game directories, not other GitHub pages or redirects", () => {
    expect(canEmbedGame({ provider: "MacVG", embedUrl: "https://macvg-games.github.io/driving-games/retro-bowl/" })).toBe(true);
    for (const embedUrl of ["https://macvg-games.github.io/", "https://macvg-games.github.io/macvg/cloaker.js", "https://macvg-games.github.io.evil.test/action-games/test/", "http://macvg-games.github.io/action-games/test/", "https://macvg-games.github.io/action-games/test/?redirect=1", "https://other.github.io/action-games/test/", "https://user:pass@macvg-games.github.io/action-games/test/"]) {
      expect(canEmbedGame({ provider: "MacVG", embedUrl })).toBe(false);
    }
  });
});
