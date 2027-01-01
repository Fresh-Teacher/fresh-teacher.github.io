import { QueryClient } from "@tanstack/react-query";
import { afterEach, expect, it, vi } from "vitest";
import { gameShardKey } from "@/lib/games/catalog-shared";

const serverReads = vi.hoisted(() => ({ game: vi.fn() }));
vi.mock("@/lib/games/catalog.functions", () => ({
  getCatalogManifestFn: vi.fn(),
  getCatalogPageFn: vi.fn(),
  getGamePageFn: serverReads.game,
}));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.resetModules();
  serverReads.game.mockClear();
});

it("reads game files directly on the custom GitHub Pages domain", async () => {
  vi.stubEnv("VITE_PUBLIC_SITE_URL", "https://freshteachers.technology");
  vi.stubEnv("VITE_GITHUB_PAGES", "true");
  const fetcher = vi.fn().mockImplementation(async (input) => {
    const path = String(input);
    if (path.endsWith("/manifest.json")) return Response.json({ total: 0 });
    if (path.includes("/games/")) return Response.json({});
    return Response.json({ items: [] });
  });
  vi.stubGlobal("fetch", fetcher);

  const { gamePageQueryOptions } = await import("@/lib/games/catalog");
  const options = gamePageQueryOptions("tetris");
  await new QueryClient().fetchQuery(options);

  expect(serverReads.game).not.toHaveBeenCalled();
  expect(fetcher.mock.calls.map(call => String(call[0]))).toContain(`/fresh-games/data/games/${gameShardKey("tetris")}.json`);
});
