import { readdirSync, readFileSync, statSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getRequest } from "@tanstack/react-start/server";

vi.mock("@tanstack/react-start/server", () => ({
  getRequest: vi.fn(() => new Request("https://arcade.example/game/test")),
}));

import { readCatalogManifest, readGamePage } from "@/lib/games/catalog.server";
import { decodeSearchEntry, gameShardKey, type SearchIndex } from "@/lib/games/catalog-shared";

afterEach(() => vi.unstubAllGlobals());

function useCatalogFiles() {
  const calls: string[] = [];
  vi.stubGlobal("fetch", vi.fn(async (input: URL) => {
    calls.push(input.pathname);
    try {
      return new Response(readFileSync(`public${input.pathname}`, "utf8"), { status: 200 });
    } catch {
      return new Response("", { status: 404 });
    }
  }));
  return calls;
}

describe("sharded player catalog", () => {
  it("reads the local catalog through the dev server when SSR drops its port", async () => {
    vi.mocked(getRequest).mockReturnValueOnce(new Request("http://localhost/"));
    const fetchMock = vi.fn(async (_input: URL) => new Response(JSON.stringify({ total: 39596 })));
    vi.stubGlobal("fetch", fetchMock);
    await readCatalogManifest();
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe("http://localhost:8080/fresh-games/data/catalog/manifest.json");
  });

  it("preserves the published origin when reading the catalog", async () => {
    vi.mocked(getRequest).mockReturnValueOnce(new Request("https://arcade.example/"));
    const fetchMock = vi.fn(async (_input: URL) => new Response(JSON.stringify({ total: 39596 })));
    vi.stubGlobal("fetch", fetchMock);
    await readCatalogManifest();
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe("https://arcade.example/fresh-games/data/catalog/manifest.json");
  });

  it("forwards preview access credentials on the same-origin catalog fallback", async () => {
    const request = new Request("https://arcade.example/", {
      headers: { Authorization: "Bearer preview-test", Cookie: "preview_session=test" },
    });
    vi.mocked(getRequest).mockReturnValueOnce(request);
    const fetchMock = vi.fn(async (_input: URL, _init?: RequestInit) =>
      new Response(JSON.stringify({ total: 39596 })),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(readCatalogManifest()).resolves.toMatchObject({ total: 39596 });
    const forwardedHeaders = new Headers(fetchMock.mock.calls[0]?.[1]?.headers);
    expect(forwardedHeaders.get("authorization")).toBe("Bearer preview-test");
    expect(forwardedHeaders.get("cookie")).toBe("preview_session=test");
  });

  it("reads deployed catalog files directly instead of making a gated self-request", async () => {
    const assetFetch = vi.fn(async (_input: Request) => new Response(JSON.stringify({ total: 39596 })));
    const request = Object.assign(new Request("https://arcade.example/"), {
      runtime: { cloudflare: { env: { ASSETS: { fetch: assetFetch } } } },
    });
    vi.mocked(getRequest).mockReturnValueOnce(request);
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await expect(readCatalogManifest()).resolves.toMatchObject({ total: 39596 });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(assetFetch).toHaveBeenCalledOnce();
    expect(assetFetch.mock.calls[0]?.[0].url).toBe("https://arcade.example/fresh-games/data/catalog/manifest.json");
  });

  it("loads an exact feed game beyond the original 43 without loading the full catalog", async () => {
    const calls = useCatalogFiles();
    const result = await readGamePage("bolt-pop-screw-puzzle");
    expect(result.game?.title).toBe("Bolt Pop! Screw Puzzle");
    expect(result.game?.embedUrl).toBe("https://html5.gamemonetize.co/kewz7xpg8t1madcp5kpei1xbxygtuu5j/");
    expect(result.total).toBe(39596);
    expect(calls.filter((path) => path.startsWith("/fresh-games/data/games/"))).toEqual([`/fresh-games/data/games/${gameShardKey("bolt-pop-screw-puzzle")}.json`]);
    expect(calls).not.toContain("/fresh-games/data/catalog/search.json");
    expect(result.related).toHaveLength(6);
    expect(result.related.some((item) => item.slug === result.game?.slug)).toBe(false);
  });

  it("does not substitute a different game for an unknown exact title", async () => {
    useCatalogFiles();
    const result = await readGamePage("e-life-simulator");
    expect(result.game).toBeNull();
    expect(result.related).toHaveLength(6);
  });

  it("loads an exact MacVG game from a single detail shard", async () => {
    const calls = useCatalogFiles();
    const result = await readGamePage("retro-bowl");
    expect(result.game?.provider).toBe("MacVG");
    expect(result.game?.embedUrl).toBe("https://macvg-games.github.io/driving-games/retro-bowl/");
    expect(calls.filter((path) => path.startsWith("/fresh-games/data/games/"))).toHaveLength(1);
    expect(calls).not.toContain("/fresh-games/data/catalog/search.json");
  });

  it("keeps browse pages limited to 48 summaries", () => {
    const page = JSON.parse(readFileSync("public/fresh-games/data/catalog/browse/all/1.json", "utf8"));
    expect(page.items).toHaveLength(48);
    expect(page.items.every((item: Record<string, unknown>) => !("embedUrl" in item) && !("description" in item))).toBe(true);
  });

  it("keeps every game detail file small enough for a slow connection", () => {
    const files = readdirSync("public/fresh-games/data/games");
    expect(files).toContain(`${gameShardKey("bolt-pop-screw-puzzle")}.json`);
    expect(Math.max(...files.map((file) => statSync(`public/fresh-games/data/games/${file}`).size))).toBeLessThan(60_000);
  });

  it("uses official HTTPS covers for all 450 MacVG games without private asset pointers", () => {
    const search = readFileSync("public/fresh-games/data/catalog/search.json", "utf8");
    const firstPage = readFileSync("public/fresh-games/data/catalog/browse/all/1.json", "utf8");
    const index = JSON.parse(search) as SearchIndex;
    const covers = index.games.map(entry => decodeSearchEntry(entry, index.categories).thumbnail)
      .filter(url => url?.startsWith("https://macvg-games.github.io/"));
    expect(covers).toHaveLength(450);
    expect(search).not.toContain("/__l5e/assets-v1/");
    expect(firstPage).not.toContain("/__l5e/assets-v1/");
    const featured = readFileSync("src/components/games/game-portal.tsx", "utf8");
    expect(featured).toContain("https://macvg-games.github.io/action-games/temple-run-2/img/og-icon.png");
    expect(featured).not.toContain("/__l5e/assets-v1/");
    const details = readdirSync("public/fresh-games/data/games").flatMap(file =>
      Object.values(JSON.parse(readFileSync(`public/fresh-games/data/games/${file}`, "utf8"))) as Array<{ provider: string; thumbnail: string }>,
    ).filter(game => game.provider === "MacVG");
    expect(details).toHaveLength(450);
    expect(details.every(game => game.thumbnail.startsWith("https://macvg-games.github.io/"))).toBe(true);
  });

  it("expands compact search rows into the same cards the lists show", () => {
    const { categories, games } = JSON.parse(readFileSync("public/fresh-games/data/catalog/search.json", "utf8")) as SearchIndex;
    expect(games).toHaveLength(39596);
    const tetris = games.find((entry) => entry[0] === "Tetris");
    expect(tetris && decodeSearchEntry(tetris, categories)).toEqual({
      slug: "tetris",
      title: "Tetris",
      category: "Puzzle",
      thumbnail: "https://img.gamemonetize.com/g8zgstvqwtavxjr39z275w6vbevvpwv6/512x384.jpg",
    });
    const local = games.find((entry) => entry[0] === "Subway Surfers");
    expect(local && decodeSearchEntry(local, categories).thumbnail).toMatch(/^https:\/\/macvg-games\.github\.io\//);
    const page = JSON.parse(readFileSync("public/fresh-games/data/catalog/browse/all/1.json", "utf8")) as { items: Array<{ slug: string }> };
    const slugs = new Set(games.map((entry) => decodeSearchEntry(entry, categories).slug));
    expect(page.items.every((item) => slugs.has(item.slug))).toBe(true);
  });
});
