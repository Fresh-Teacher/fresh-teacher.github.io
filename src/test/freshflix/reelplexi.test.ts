import { afterEach, describe, expect, it, vi } from "vitest";
import { reelplexiId, reelplexiInput, reelplexiMovie, reelplexiPage, safeReelplexiEmbed } from "@/lib/freshflix/reelplexi";
import { detailReelplexi, listReelplexi, playReelplexi } from "@/lib/freshflix/reelplexi.server";

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });
const movie = { id: 12, title: "Example movie", poster_url: "https://images.example/movie.jpg", release_date: "2026-01-01", vj: "VJ Junior", genres: ["Action"], overview: "Example overview", private_account: "must not leave server" };
describe("FreshFlix Reelplexi provider", () => {
  it("exposes only public movie metadata and preserves provider identity", () => {
    expect(reelplexiMovie(movie)).toEqual({ id: "12", title: "Example movie", poster: "https://images.example/movie.jpg", year: "2026", vj: "VJ Junior", genres: ["Action"], overview: "Example overview" });
    expect(reelplexiMovie({ ...movie, id: "../account" })).toBeNull();
  });
  it("does not expose credential-bearing artwork", () => {
    expect(reelplexiMovie({ ...movie, poster_url: "https://images.example/movie.jpg?api_key=private" })?.poster).toBeNull();
  });
  it("paginates only within provider-reported pages and bounds each response", () => {
    expect(reelplexiPage({ data: [movie], pagination: { total_pages: 2 } }, 1).nextPage).toBe(2);
    expect(reelplexiPage({ data: [movie], pagination: { total_pages: 2 } }, 2).nextPage).toBeNull();
    expect(reelplexiPage({ data: Array(50).fill(movie), pagination: { total_pages: 900 } }, 500)).toMatchObject({ nextPage: null });
    expect(reelplexiPage({ data: Array(50).fill(movie) }, 1).items).toHaveLength(24);
  });
  it("rejects invalid pages, long searches and arbitrary provider paths", () => {
    expect(reelplexiInput.safeParse({ page: 0, q: "" }).success).toBe(false);
    expect(reelplexiInput.safeParse({ page: 1, q: "x".repeat(121) }).success).toBe(false);
    expect(reelplexiId.safeParse({ id: "../../account" }).success).toBe(false);
  });
  it("accepts only temporary official movie embeds, never permanent keys", () => {
    expect(safeReelplexiEmbed({ embed_url: "https://api.reelplexi.com/v1/embed/movie/12?token=example" })).toContain("token=example");
    for (const url of ["https://api.reelplexi.com/v1/embed/movie/12?key=private", "https://api.reelplexi.com/v1/embed/movie/12?token=example&key=private", "https://other.example/v1/embed/movie/12?token=example", "https://api.reelplexi.com/v1/embed/movie/12", "http://api.reelplexi.com/v1/embed/movie/12?token=example"]) expect(safeReelplexiEmbed({ embed_url: url })).toBeNull();
  });
  it("uses the private saved key only in the provider header", async () => {
    vi.stubEnv("STRIPE_LIVE_API_KEY", "example-private-test-credential");
    const fetcher = vi.fn().mockResolvedValue(Response.json({ data: [movie], pagination: { total_pages: 2 } }));
    vi.stubGlobal("fetch", fetcher);
    expect(await listReelplexi({ page: 1, q: "Action" })).toMatchObject({ ok: true, data: { items: [{ id: "12" }], nextPage: 2 } });
    expect(fetcher.mock.calls[0]?.[0]).toBe("https://api.reelplexi.com/v1/movies/search?page=1&per_page=24&q=Action");
    expect(fetcher.mock.calls[0]?.[1].headers["X-API-Key"]).toBe("example-private-test-credential");
  });
  it("returns a safe failure when the provider blocks the server", async () => {
    vi.stubEnv("STRIPE_LIVE_API_KEY", "example-private-test-credential");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ error_code: 1010, detail: "private diagnostics" }, { status: 403 })));
    expect(await listReelplexi({ page: 1, q: "" })).toEqual({ ok: false, status: 403, error: "Reelplexi’s security service blocked this server. The provider needs to allow access." });
  });
  it("requests fresh playback grants with the documented POST", async () => {
    vi.stubEnv("STRIPE_LIVE_API_KEY", "example-private-test-credential");
    const fetcher = vi.fn().mockResolvedValue(Response.json({ embed_url: "https://api.reelplexi.com/v1/embed/movie/12?token=example" }));
    vi.stubGlobal("fetch", fetcher);
    expect(await playReelplexi("12")).toMatchObject({ ok: true });
    expect(fetcher.mock.calls[0]?.[0]).toBe("https://api.reelplexi.com/v1/embed/token?content_id=12&content_type=movie");
    expect(fetcher.mock.calls[0]?.[1].method).toBe("POST");
  });
  it("reads movie details without returning raw provider fields", async () => {
    vi.stubEnv("STRIPE_LIVE_API_KEY", "example-private-test-credential");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ data: movie })));
    expect(await detailReelplexi("12")).toEqual({ ok: true, data: reelplexiMovie(movie) });
  });
});