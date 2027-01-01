import { afterEach, expect, it, vi } from "vitest";

const localCatalog = vi.hoisted(() => ({ getHome: vi.fn(() => ({ sections: [] })) }));
const serverCatalog = vi.hoisted(() => ({ getHome: vi.fn() }));
vi.mock("@/lib/freshflix/movie-catalog", () => localCatalog);
vi.mock("@/lib/freshflix/tmdb.functions", () => serverCatalog);

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
  localCatalog.getHome.mockClear();
  serverCatalog.getHome.mockClear();
});

it("reads the bundled movie catalog on the custom GitHub Pages domain", async () => {
  vi.stubEnv("VITE_PUBLIC_SITE_URL", "https://freshteachers.technology");
  vi.stubEnv("VITE_GITHUB_PAGES", "true");
  vi.stubEnv("VITE_MOVIE_DATA_ORIGIN", "");

  const { getHome } = await import("@/lib/freshflix/movie-api");
  await getHome();

  expect(localCatalog.getHome).toHaveBeenCalledOnce();
  expect(serverCatalog.getHome).not.toHaveBeenCalled();
});
