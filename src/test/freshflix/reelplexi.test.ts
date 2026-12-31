import { afterEach, describe, expect, it, vi } from "vitest";
import { reelplexiId, reelplexiInput, reelplexiMovie, reelplexiPage, safeReelplexiDownload, safeReelplexiEmbed } from "@/lib/freshflix/reelplexi";
import { reelplexiPublicKeyPem } from "@/lib/freshflix/reelplexi-signing.server";
import { detailReelplexi, downloadReelplexi, listReelplexi, playReelplexi } from "@/lib/freshflix/reelplexi.server";

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });
const movie = { id: 12, title: "Example movie", poster_url: "https://images.example/movie.jpg", release_date: "2026-01-01", vj: "VJ Junior", genres: ["Action"], overview: "Example overview", private_account: "must not leave server" };
const SEED = "example-signing-seed-0123456789-abcdefghij";
const connect = () => { vi.stubEnv("REELPLEXI_API_KEY", "example-private-test-credential"); vi.stubEnv("REELPLEXI_SIGNING_SEED", SEED); };
describe("FreshFlix Reelplexi provider", () => {
  it("exposes only public movie metadata and preserves provider identity", () => {
    expect(reelplexiMovie(movie)).toEqual({ id: "12", title: "Example movie", poster: "https://images.example/movie.jpg", year: "2026", vj: "VJ Junior", genres: ["Action"], overview: "Example overview", versions: [] });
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
    connect();
    const fetcher = vi.fn().mockResolvedValue(Response.json({ data: [movie], pagination: { total_pages: 2 } }));
    vi.stubGlobal("fetch", fetcher);
    expect(await listReelplexi({ page: 1, q: "Action" })).toMatchObject({ ok: true, data: { items: [{ id: "12" }], nextPage: 2 } });
    expect(fetcher.mock.calls[0]?.[0]).toBe("https://api.reelplexi.com/v1/movies/search?page=1&per_page=24&q=Action");
    expect(fetcher.mock.calls[0]?.[1].headers["X-API-Key"]).toBe("example-private-test-credential");
  });
  it("returns a safe failure when the provider blocks the server", async () => {
    connect();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ error_code: 1010, detail: "private diagnostics" }, { status: 403 })));
    expect(await listReelplexi({ page: 1, q: "" })).toEqual({ ok: false, status: 403, error: "Reelplexi’s security service blocked this server. The provider needs to allow access." });
  });
  it("requests fresh playback grants with the documented POST", async () => {
    connect();
    const fetcher = vi.fn().mockResolvedValue(Response.json({ embed_url: "https://api.reelplexi.com/v1/embed/movie/12?token=example" }));
    vi.stubGlobal("fetch", fetcher);
    expect(await playReelplexi("12", "embed")).toMatchObject({ ok: true, data: { mode: "embed" } });
    expect(fetcher.mock.calls[0]?.[0]).toBe("https://api.reelplexi.com/v1/embed/token?content_id=12&content_type=movie");
    expect(fetcher.mock.calls[0]?.[1].method).toBe("POST");
  });
  it("reads movie details without returning raw provider fields", async () => {
    connect();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ data: movie })));
    expect(await detailReelplexi("12")).toEqual({ ok: true, data: reelplexiMovie(movie) });
  });
  it("signs every request with the registered key over method, path and time", async () => {
    connect();
    const fetcher = vi.fn().mockResolvedValue(Response.json({ embed_url: "https://api.reelplexi.com/v1/embed/movie/12?token=example" }));
    vi.stubGlobal("fetch", fetcher);
    await playReelplexi("12", "embed");
    const headers = fetcher.mock.calls[0]?.[1].headers as Record<string, string>;
    const pem = await reelplexiPublicKeyPem();
    const spki = Uint8Array.from(atob((pem ?? "").replace(/-----[A-Z ]+-----|\s/g, "")), c => c.charCodeAt(0));
    const publicKey = await crypto.subtle.importKey("spki", spki, { name: "Ed25519" }, false, ["verify"]);
    const signature = Uint8Array.from(atob(headers["X-Signature"] ?? ""), c => c.charCodeAt(0));
    const verify = (text: string) => crypto.subtle.verify({ name: "Ed25519" }, publicKey, signature, new TextEncoder().encode(text));
    expect(Math.abs(Number(headers["X-Timestamp"]) - Date.now() / 1000)).toBeLessThan(5);
    expect(await verify(`POST\n/v1/embed/token\n${headers["X-Timestamp"]}\nweb.signer`)).toBe(true);
    expect(await verify(`GET\n/v1/embed/token\n${headers["X-Timestamp"]}\nweb.signer`)).toBe(false);
    expect(JSON.stringify(fetcher.mock.calls[0]?.[1])).not.toContain(SEED);
  });
  it("never sends the live key unsigned", async () => {
    vi.stubEnv("REELPLEXI_API_KEY", "example-private-test-credential");
    vi.stubEnv("REELPLEXI_SIGNING_SEED", "");
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);
    expect(await listReelplexi({ page: 1, q: "" })).toMatchObject({ ok: false, status: 503 });
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("lists the other VJ versions the provider reports, and nothing else", () => {
    expect(reelplexiMovie({ ...movie, available_vj_versions: [{ id: 5, vj: "VJ Junior" }, { id: 12, vj: "VJ Emmy" }, { id: "../x", vj: "Bad" }, { id: 9 }] })?.versions)
      .toEqual([{ id: "5", vj: "VJ Junior" }, { id: "12", vj: "VJ Emmy" }]);
  });
  it("requests a fresh download link and hands over only provider file addresses", async () => {
    connect();
    const fetcher = vi.fn().mockResolvedValue(Response.json({ download_url: "https://s3.eu-west-1.wasabisys.com/bucket/movie.mkv?X-Amz-Signature=abc" }));
    vi.stubGlobal("fetch", fetcher);
    expect(await downloadReelplexi("12")).toEqual({ ok: true, data: { url: "https://s3.eu-west-1.wasabisys.com/bucket/movie.mkv?X-Amz-Signature=abc" } });
    expect(fetcher.mock.calls[0]?.[0]).toBe("https://api.reelplexi.com/v1/download/movie/12");
    expect(safeReelplexiDownload({ download_url: "https://api.reelplexi.com/v1/download/proxy?token=t" })).toContain("token=t");
    for (const url of ["http://s3.eu-west-1.wasabisys.com/a.mkv", "https://evil.example/a.mkv", "https://api.reelplexi.com/v1/download/proxy?key=private", "blob:https://x/1"]) expect(safeReelplexiDownload({ download_url: url })).toBeNull();
  });
  it("plays the direct video first and lists VJ versions from their own endpoint", async () => {
    connect();
    const fetcher = vi.fn(async (url: string) => url.endsWith("/vj-versions") ? Response.json({ versions: [{ id: 12, vj: "VJ Junior" }, { id: 40, vj: "VJ Emmy" }] })
      : url.includes("/stream/") ? Response.json({ stream_url: "https://api.reelplexi.com/v1/stream/proxy?token=t", embed_url: "https://api.reelplexi.com/v1/embed/movie/12?key=None" })
      : Response.json(movie));
    vi.stubGlobal("fetch", fetcher);
    expect(await playReelplexi("12")).toEqual({ ok: true, data: { url: "https://api.reelplexi.com/v1/stream/proxy?token=t", mode: "stream" } });
    expect((await detailReelplexi("12"))).toMatchObject({ ok: true, data: { versions: [{ id: "12", vj: "VJ Junior" }, { id: "40", vj: "VJ Emmy" }] } });
  });
  it("tells a visitor on a website address Reelplexi has not allowed, instead of a silent spinner", async () => {
    connect();
    const viewer = { origin: "https://not-allowed.example", agent: "Mozilla/5.0" };
    const fetcher = vi.fn(async (url: string, init?: RequestInit) => url.includes("/stream/movie/") ? Response.json({ stream_url: "https://api.reelplexi.com/v1/stream/proxy?token=t" })
      : new Headers(init?.headers).get("Referer") === "https://freshteachers.technology/" ? new Response("x", { status: 206 }) : Response.json({ error: "forbidden_origin" }, { status: 403 }));
    vi.stubGlobal("fetch", fetcher);
    expect(await playReelplexi("12", "stream", viewer)).toMatchObject({ ok: false, status: 403 });
    expect(await playReelplexi("12", "stream", { ...viewer, origin: "https://freshteachers.technology" })).toMatchObject({ ok: true, data: { mode: "stream" } });
    // The check sends neither the key nor the signature to the video address.
    const probe = new Headers(fetcher.mock.calls[1]?.[1]?.headers);
    expect([probe.get("X-API-Key"), probe.get("Authorization"), probe.get("X-Signature")]).toEqual([null, null, null]);
  });
  it("uses the key registered for the visitor's website address", async () => {
    connect();
    vi.stubEnv("REELPLEXI_PREVIEW_API_KEY", "example-second-test-credential");
    const fetcher = vi.fn(async (_url: string, _init: { headers: Record<string, string> }) => Response.json({ data: [movie] }));
    vi.stubGlobal("fetch", fetcher);
    const sent = (n: number) => fetcher.mock.calls[n]?.[1].headers ?? {};
    await listReelplexi({ page: 1, q: "" }, "https://fresh-teacher.github.io");
    await listReelplexi({ page: 1, q: "" }, "https://id-preview--b78d6d5d-29fd-4eab-b427-8ae0db89089a.lovable.app");
    await listReelplexi({ page: 1, q: "" }, "https://freshteachers.technology");
    await listReelplexi({ page: 1, q: "" }, "https://someone-else.example");
    await listReelplexi({ page: 1, q: "" }, "https://preview--fresh-teacher-class-compass.lovable.app");
    await listReelplexi({ page: 1, q: "" }, "https://freshteachers.tech");
    expect([0, 1, 2, 3, 4, 5].map(n => [sent(n)["X-API-Key"], sent(n)["Origin"]])).toEqual([
      ["example-second-test-credential", "https://fresh-teacher.github.io"],
      ["example-second-test-credential", "https://id-preview--b78d6d5d-29fd-4eab-b427-8ae0db89089a.lovable.app"],
      ["example-private-test-credential", "https://freshteachers.technology"],
      ["example-private-test-credential", "https://freshteachers.technology"],
      ["example-second-test-credential", "https://preview--fresh-teacher-class-compass.lovable.app"],
      ["example-second-test-credential", "https://freshteachers.tech"],
    ]);
  });
});
