import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("static Reelplexi connection", () => {
  it("uses the Lovable backend for browsing and playback on the GitHub Pages site", async () => {
    vi.stubEnv("VITE_PUBLIC_SITE_URL", "https://fresh-teacher.github.io");
    vi.stubEnv("VITE_GITHUB_PAGES", "true");
    vi.stubEnv("VITE_REELPLEXI_ORIGIN", "https://freshteachers.technology");
    const fetcher = vi.fn().mockResolvedValue(Response.json({ ok: true, data: { items: [], nextPage: null } }));
    vi.stubGlobal("fetch", fetcher);

    const { getReelplexiMovies, getReelplexiPlayer } = await import("@/lib/freshflix/reelplexi-api");
    await getReelplexiMovies(1);
    await getReelplexiPlayer("12");

    expect(fetcher).toHaveBeenCalledTimes(2);
    const catalogUrl = new URL(String(fetcher.mock.calls[0]?.[0]));
    expect(catalogUrl.origin).toBe("https://freshteachers.technology");
    expect(catalogUrl.pathname).toBe("/api/public/reelplexi");
    expect(catalogUrl.searchParams.get("action")).toBe("list");
    const playerUrl = new URL(String(fetcher.mock.calls[1]?.[0]));
    expect(playerUrl.origin).toBe("https://freshteachers.technology");
    expect(playerUrl.searchParams.get("action")).toBe("play");
    expect(fetcher.mock.calls[1]?.[1]?.method).toBe("POST");
  });

  it("defaults static playback to the Lovable domain", async () => {
    vi.stubEnv("VITE_PUBLIC_SITE_URL", "https://freshteachers.technology");
    vi.stubEnv("VITE_GITHUB_PAGES", "true");
    vi.stubEnv("VITE_REELPLEXI_ORIGIN", "");
    const fetcher = vi.fn().mockResolvedValue(Response.json({ ok: true, data: { items: [], nextPage: null } }));
    vi.stubGlobal("fetch", fetcher);

    const { getReelplexiMovies } = await import("@/lib/freshflix/reelplexi-api");
    await getReelplexiMovies(1);

    expect(new URL(String(fetcher.mock.calls[0]?.[0])).origin).toBe("https://freshteachers.technology");
  });
});
