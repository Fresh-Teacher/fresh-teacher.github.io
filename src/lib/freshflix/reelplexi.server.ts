import { reelplexiMovie, reelplexiPage, reelplexiVersions, safeReelplexiDownload, safeReelplexiEmbed, safeReelplexiStream, type ReelplexiMovie, type ReelplexiPage, type ReelplexiResult } from "./reelplexi";
import { reelplexiSignature } from "./reelplexi-signing.server";

const SITE = "https://freshteachers.technology";
// Reelplexi ties each key to the website addresses it may play on, so the visitor's address picks the key.
const SECOND_KEY = "REELPLEXI_PREVIEW_API_KEY";
const KEY_BY_HOST: Record<string, string> = {
  "preview--fresh-teacher-class-compass.lovable.app": SECOND_KEY,
  "id-preview--b78d6d5d-29fd-4eab-b427-8ae0db89089a.lovable.app": SECOND_KEY,
  "fresh-teacher.github.io": SECOND_KEY,
  "freshteachers.tech": SECOND_KEY,
  "www.freshteachers.tech": SECOND_KEY,
};
function account(site?: string): { key: string | undefined; site: string } {
  let host = "";
  try { host = new URL(site ?? "").hostname; } catch { /* Unknown address: the main key. */ }
  const name = Object.hasOwn(KEY_BY_HOST, host) ? KEY_BY_HOST[host] : undefined;
  const own = name ? process.env[name] : undefined;
  if (own) return { key: own, site: `https://${host}` };
  return { key: process.env["REELPLEXI_API_KEY"], site: SITE };
}
/** The website address a request came from: the page's own, or the calling site's for the public endpoint. */
export function reelplexiSite(header: (name: string) => string | null | undefined): string {
  const origin = header("origin");
  if (origin && origin !== "null") return origin;
  try { return new URL(header("referer") ?? "").origin; } catch { /* No referer on a first page load. */ }
  const host = header("x-forwarded-host") ?? header("host");
  return host ? `https://${host.split(",")[0]?.trim() ?? ""}` : "";
}
async function request(path: string, method: "GET" | "POST" = "GET", from?: string): Promise<ReelplexiResult<unknown>> {
  const { key, site: SITE } = account(from);
  if (!key) return { ok: false, status: 503, error: "Reelplexi is not connected yet. Your other movies remain available." };
  const url = `https://api.reelplexi.com/v1${path}`;
  // A request without a signature is never sent: an unsigned live key is what gets a server blocked.
  let signed: Record<string, string> | null = null;
  try { signed = await reelplexiSignature(method, new URL(url).pathname); } catch { /* Treated as not set up. */ }
  if (!signed) return { ok: false, status: 503, error: "Reelplexi request signing is not set up yet. Your other movies remain available." };
  try {
    const response = await fetch(url, { method, redirect: "error", signal: AbortSignal.timeout(15000),
      // The catalog endpoints only read the Bearer form; the X-API-Key form alone answers "Missing API key".
      headers: { Authorization: `Bearer ${key}`, "X-API-Key": key, Accept: "application/json", Origin: SITE, Referer: `${SITE}/`, ...signed, "X-App-Timestamp": signed["X-Timestamp"] ?? "", "X-App-Signature": signed["X-Signature"] ?? "" } });
    if (!response.ok) {
      // Do not log provider bodies: they can contain credentials or signed media addresses.
      let blocked = false, origin = false, unsigned = false;
      try {
        const text = await response.text();
        blocked = /\b1010\b/.test(text);
        origin = /forbidden_origin|not authorized/i.test(text);
        unsigned = /signature verification failed/i.test(text);
      } catch { /* Status is sufficient for other failures. */ }
      return { ok: false, status: response.status, error: blocked ? "Reelplexi’s security service blocked this server. The provider needs to allow access."
        : unsigned ? "Reelplexi rejected this site’s request signature. The key’s Serverless Crypto Public Key must be this site’s public key, or left empty."
        : response.status === 401 ? "Reelplexi did not accept the saved API key or its signature."
        : origin ? "Reelplexi does not allow this website address yet. Add it to the key’s Allowed Domains."
        : response.status === 403 ? "Reelplexi refused access. Check your key restrictions and plan permissions."
        : response.status === 404 ? "This Reelplexi movie is no longer available."
        : response.status === 429 ? "Reelplexi’s usage limit has been reached. Please try again later."
        : "Reelplexi is temporarily unavailable. Your other movies remain available." };
    }
    const body: unknown = await response.json();
    // The provider must never send the master key back to visitors, even in metadata.
    if (JSON.stringify(body).includes(key)) return { ok: false, status: 502, error: "Reelplexi returned an unsafe response." };
    return { ok: true, data: body };
  } catch { return { ok: false, status: 502, error: "Reelplexi could not be reached. Please try again later." }; }
}
export async function listReelplexi({ page, q }: { page: number; q: string }, site?: string): Promise<ReelplexiResult<ReelplexiPage>> {
  const params = new URLSearchParams({ page: String(page), per_page: "24" });
  if (q) params.set("q", q);
  const result = await request(`${q ? "/movies/search" : "/movies"}?${params}`, "GET", site);
  return result.ok ? { ok: true, data: reelplexiPage(result.data, page) } : result;
}
export async function detailReelplexi(id: string, site?: string): Promise<ReelplexiResult<ReelplexiMovie>> {
  // The other VJ versions come from their own endpoint; its failure must not hide the movie.
  const [result, versions] = await Promise.all([request(`/movies/${id}`, "GET", site), request(`/movies/${id}/vj-versions`, "GET", site)]);
  if (!result.ok) return result;
  const body = result.data as Record<string, unknown> | null;
  const movie = reelplexiMovie(body?.["data"] ?? body);
  if (!movie) return { ok: false, status: 404, error: "This Reelplexi movie is no longer available." };
  const listed = versions.ok ? reelplexiVersions((versions.data as Record<string, unknown> | null)?.["versions"]) : [];
  return { ok: true, data: listed.length ? { ...movie, versions: listed } : movie };
}
export type ReelplexiViewer = { origin: string; agent: string };
/**
 * Reelplexi answers a video request from a website address it has not allowed with an error the
 * browser hides, which leaves the player spinning. Asking as the visitor's site first turns
 * that into a clear message. Only that exact refusal counts; anything else lets playback proceed.
 */
async function originRefused(url: string, viewer: ReelplexiViewer): Promise<boolean> {
  try {
    if (!/^https?:\/\/[^/\s]+$/.test(viewer.origin)) return false;
    const response = await fetch(url, { headers: { Range: "bytes=0-0", Referer: `${viewer.origin}/`, "User-Agent": viewer.agent.slice(0, 300) }, signal: AbortSignal.timeout(8000) });
    if (response.status !== 403) { await response.body?.cancel(); return false; }
    return /forbidden_origin/.test((await response.text()).slice(0, 500));
  } catch { return false; }
}
/** A fresh short-lived link per press; never cached, and never the ?key= form. */
export async function playReelplexi(id: string, mode: "stream" | "embed" = "stream", viewer?: ReelplexiViewer): Promise<ReelplexiResult<{ url: string; mode: "stream" | "embed" }>> {
  const result = mode === "stream" ? await request(`/stream/movie/${id}`, "GET", viewer?.origin) : await request(`/embed/token?content_id=${id}&content_type=movie`, "POST", viewer?.origin);
  if (!result.ok) return result;
  const url = mode === "stream" ? safeReelplexiStream(result.data) : safeReelplexiEmbed(result.data);
  if (!url) return { ok: false, status: 502, error: "Reelplexi did not provide a safe temporary player link." };
  if (mode === "stream" && viewer && await originRefused(url, viewer)) return { ok: false, status: 403, error: "Reelplexi does not allow this website address to play movies yet. Add it to the key’s Allowed Domains." };
  return { ok: true, data: { url, mode } };
}
/** A fresh signed file link per press; these expire, so they are never stored. */
export async function downloadReelplexi(id: string, site?: string): Promise<ReelplexiResult<{ url: string }>> {
  const result = await request(`/download/movie/${id}`, "GET", site);
  if (!result.ok) return result.status === 403 ? { ...result, error: "Downloads are not included for this movie on the current Reelplexi plan." } : result;
  const url = safeReelplexiDownload(result.data);
  return url ? { ok: true, data: { url } } : { ok: false, status: 502, error: "Reelplexi did not provide a safe download link." };
}
