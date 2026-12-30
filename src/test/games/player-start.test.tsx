import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ComponentType, ReactNode } from "react";

const route = vi.hoisted(() => ({ component: null as ComponentType | null }));
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: { component: ComponentType }) => {
    route.component = options.component;
    return { useParams: () => ({ slug: "tetris" }) };
  },
  Link: ({ children }: { children: ReactNode }) => <a>{children}</a>,
  notFound: vi.fn(),
  useRouter: vi.fn(),
}));
vi.mock("@/lib/games/catalog", () => ({ gamePageQueryOptions: vi.fn() }));
vi.mock("@tanstack/react-query", () => ({
  useSuspenseQuery: () => ({ data: {
    game: { slug: "tetris", title: "Tetris", category: "Puzzle", thumbnail: "/cover.webp", provider: "GameMonetize", embedUrl: "https://html5.gamemonetize.com/test/", instructions: "Use arrows", devices: "All", orientation: "Landscape" },
    related: [],
  } }),
}));
vi.mock("@/components/games/game-card", () => ({ GameCard: () => null }));
vi.mock("@/lib/games/recent-games", () => ({ recordRecentGame: vi.fn() }));
import "@/routes/games.game.$slug";
import { recordRecentGame } from "@/lib/games/recent-games";

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("IntersectionObserver", class {
    observe() {}
    disconnect() {}
  });
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("low-data game start", () => {
  it("shows the cover without creating a game iframe until Play is tapped", () => {
    const Component = route.component;
    if (!Component) throw new Error("Missing game route");
    const { container } = render(<Component />);
    expect(container.querySelector("iframe")).toBeNull();
    expect(recordRecentGame).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Play now" }));
    const frame = screen.getByTitle("Tetris game");
    expect(frame).toHaveAttribute("src", "https://html5.gamemonetize.com/test/");
    expect(recordRecentGame).not.toHaveBeenCalled();
    fireEvent.load(frame);
    expect(recordRecentGame).toHaveBeenCalledOnce();
    fireEvent.load(frame);
    expect(recordRecentGame).toHaveBeenCalledOnce();
  });
});