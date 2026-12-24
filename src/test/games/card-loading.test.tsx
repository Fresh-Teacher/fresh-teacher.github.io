import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render } from "@testing-library/react";
import type { ReactNode } from "react";
import { GameCard } from "@/components/games/game-card";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: ReactNode }) => <a>{children}</a>,
}));
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("low-data card images", () => {
  it("waits until a later card is near the viewport and omits invisible blur", () => {
    let reveal: IntersectionObserverCallback | undefined;
    let target: Element | undefined;
    vi.stubGlobal("IntersectionObserver", class {
      constructor(callback: IntersectionObserverCallback) { reveal = callback; }
      observe(element: Element) { target = element; }
      unobserve() {}
    });
    const { container } = render(<GameCard index={20} game={{ slug: "tetris", title: "Tetris", category: "Puzzle", thumbnail: "https://img.gamemonetize.com/test/512x384.jpg" }} />);
    expect(container.querySelectorAll("img")).toHaveLength(0);
    if (!target || !reveal) throw new Error("Missing viewport observer");
    const entry = { isIntersecting: true, target } as IntersectionObserverEntry;
    act(() => reveal?.([entry], {} as IntersectionObserver));
    expect(container.querySelectorAll("img")).toHaveLength(1);
    expect(container.querySelector(".portal-game-card-backdrop")).toBeNull();
  });
});