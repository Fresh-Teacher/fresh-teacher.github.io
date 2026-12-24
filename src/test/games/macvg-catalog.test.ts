import { describe, expect, it } from "vitest";
import { normalizeMacVGEntry } from "@/lib/games/macvg-catalog";

const entry = {
  id: 184, name: "Retro Bowl", category: "driving",
  link: "https://macvg-games.github.io/driving-games/retro-bowl/",
  thumb: "splash.png", controls: ["Click to play", "Mouse: aim"],
  about: "<p>Football game</p>", build: "HTML5, JavaScript",
};

describe("MacVG metadata", () => {
  it("preserves the exact game URL, artwork, and controls in the existing catalog format", () => {
    const game = normalizeMacVGEntry(entry);
    expect(game?.slug).toBe("retro-bowl");
    expect(game?.embedUrl).toBe(entry.link);
    expect(game?.thumbnail).toBe(`${entry.link}splash.png`);
    expect(game?.instructions).toBe("Click to play; Mouse: aim");
    expect(game?.description).toBe("Football game");
    expect(game?.category).toBe("Racing");
    expect(game?.devices).toContain("not verified");
  });
  it("rejects external game addresses and untrusted artwork", () => {
    expect(normalizeMacVGEntry({ ...entry, link: "https://example.com/retro-bowl/" })).toBeNull();
    expect(normalizeMacVGEntry({ ...entry, thumb: "https://example.com/image.png" })?.thumbnail).toBeNull();
  });
});