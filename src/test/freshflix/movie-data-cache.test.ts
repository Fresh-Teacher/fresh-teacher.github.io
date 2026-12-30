import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
// Retained archive behavior is tested independently of the live outage catalog.
// catalog-visibility/imported-catalog tests exercise the real imported-only mode.
vi.mock("@/lib/freshflix/catalog-visibility", () => ({
  MAASOKULUTIMBE_ONLY: false,
  visibleMovieSources: <T,>(archived: readonly T[], imported: readonly T[]) => [...archived, ...imported],
}));
vi.mock("@/data/freshflix/maasokulutimbe-movies.json", () => ({ default: { translated: [], original: [] } }));
vi.mock("@/data/freshflix/catalog-summary.json", async () => {
  const { buildCatalogSummary } = await import("@/lib/freshflix/luganda-movies");
  return { default: buildCatalogSummary() };
});


vi.mock('@tanstack/react-start', () => ({
  createServerFn: () => {
    const builder = {
      inputValidator: () => builder,
      handler: (handler: (input: unknown) => unknown) => handler,
    };
    return builder;
  },
}));

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.useRealTimers(); });

let catalog: typeof import('@/lib/freshflix/movie-catalog');
// Import the large, bundled catalog before fake clocks and per-test network mocks.
beforeAll(async () => { catalog = await import('@/lib/freshflix/movie-catalog'); }, 60000);

describe('Upstream movie cache', () => {
  it('reuses successful requests and refreshes after ten minutes', async () => {
    vi.useFakeTimers();
    vi.stubEnv('TMDB_API_KEY', 'test-key');
    const fetcher = vi.fn(async () => ({ ok: true, json: async () => ({ id: 982001, title: 'Cached Film', videos: { results: [] } }) }));
    vi.stubGlobal('fetch', fetcher);
    const { getDetail } = catalog;
    const input = { data: { kind: 'movie' as const, id: 982001 } };
    const first = await getDetail(input);
    expect((await getDetail(input)).title).toBe(first.title);
    expect(fetcher).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(600_000);
    await getDetail(input);
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('does not cache upstream failures', async () => {
    vi.stubEnv('TMDB_API_KEY', 'test-key');
    const fetcher = vi.fn()
      .mockResolvedValueOnce({ ok: false, status: 503 })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ id: 982002, title: 'Recovered Film' }) });
    vi.stubGlobal('fetch', fetcher);
    const { getDetail } = catalog;
    const input = { data: { kind: 'movie' as const, id: 982002 } };
    await expect(getDetail(input)).rejects.toThrow('503');
    expect((await getDetail(input)).title).toBe('Recovered Film');
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
});