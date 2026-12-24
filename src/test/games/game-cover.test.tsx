import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { GameCover } from "@/components/games/game-cover";
import { GAME_COVER_BASE, gameCoverSources } from "@/lib/games/game-cover";

const provider = "https://img.gamemonetize.com/s9jn70yosylulxoqbt9yeuhkxcdv8k2u/512x384.jpg";
const stored = `${GAME_COVER_BASE}/games/covers/s9jn70yosylulxoqbt9yeuhkxcdv8k2u.webp`;
afterEach(cleanup);

describe("Cloudflare game covers", () => {
  it("uses the uploaded WebP first and keeps the provider as fallback", () => {
    expect(gameCoverSources(provider)).toEqual([stored, provider]);
  });
  it("preserves MacVG and non-matching artwork without guessing bucket keys", () => {
    const local = "/__l5e/assets-v1/id/temple-run-2-macvg.webp";
    expect(gameCoverSources(local)).toEqual([local]);
    expect(gameCoverSources("https://other.example/cover.jpg")).toEqual(["https://other.example/cover.jpg"]);
    expect(gameCoverSources("https://img.gamemonetize.com.evil.example/id/512x384.jpg")).toEqual(["https://img.gamemonetize.com.evil.example/id/512x384.jpg"]);
    expect(gameCoverSources(null)).toEqual([]);
  });
  it("requests the original only after an image error, then stops retrying", () => {
    const { container } = render(<GameCover thumbnail={provider} alt="Game cover" />);
    expect(screen.getByRole("img", { name: "Game cover" })).toHaveAttribute("src", stored);
    fireEvent.error(screen.getByRole("img", { name: "Game cover" }));
    expect(screen.getByRole("img", { name: "Game cover" })).toHaveAttribute("src", provider);
    fireEvent.error(screen.getByRole("img", { name: "Game cover" }));
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("svg")).not.toBeNull();
  });
  it("starts at the stored cover again when the game changes", () => {
    const { rerender } = render(<GameCover thumbnail={provider} alt="Game cover" />);
    fireEvent.error(screen.getByRole("img", { name: "Game cover" }));
    const next = "https://img.gamemonetize.com/next/512x384.jpg";
    rerender(<GameCover thumbnail={next} alt="Game cover" />);
    expect(screen.getByRole("img", { name: "Game cover" })).toHaveAttribute("src", `${GAME_COVER_BASE}/games/covers/next.webp`);
  });
});