import { beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    const builder = {
      inputValidator: () => builder,
      handler: (handler: (input: unknown) => unknown) => handler,
    };
    return builder;
  },
}));

describe("Translated genre paging", () => {
  let catalog: typeof import('@/lib/freshflix/movie-catalog');
  beforeAll(async () => {
    catalog = await import('@/lib/freshflix/movie-catalog');
    vi.stubEnv("TMDB_API_KEY", "test-key");
    vi.stubGlobal("fetch", vi.fn(() => Promise.reject(new Error("Genre browsing must stay local"))));
  }, 60000);

  it("uses the pre-indexed genre and local movie identity without TMDB calls", async () => {
    const { getCategoryPage } = catalog;
    const page = await getCategoryPage({ data: { slug: "translated-action-movies", page: 1 } });
    expect(page?.items).toHaveLength(24);
    expect(page?.items.every((movie) => movie.genreIds?.includes(28) && Boolean(movie.lugandaVj))).toBe(true);
    expect(page?.items.every((movie) => movie.id < 0)).toBe(true);
    expect(page?.items.some((movie) => movie.genreIds?.includes(35) && !movie.genreIds?.includes(28))).toBe(false);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("paginates translated genres in disjoint local batches", async () => {
    const { getCategoryPage } = catalog;
    const first = await getCategoryPage({ data: { slug: "translated-action-movies", page: 1 } });
    const second = await getCategoryPage({ data: { slug: "translated-action-movies", page: 2 } });
    expect(first?.nextPage).toBe(2);
    expect(second?.items).toHaveLength(24);
    expect(second?.total).toBe(first?.total);
    const releaseKey = (movie: { id: number; lugandaVj?: string }) => `${movie.id}-${movie.lugandaVj ?? ""}`;
    const firstIds = new Set(first?.items.map(releaseKey));
    expect(second?.items.some((movie) => firstIds.has(releaseKey(movie)))).toBe(false);
    const last = await getCategoryPage({ data: { slug: "translated-action-movies", page: 500 } });
    expect(last?.nextPage).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });
});
