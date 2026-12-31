import { reelplexiMovie, reelplexiPage, safeReelplexiDownload, safeReelplexiEmbed, type ReelplexiMovie, type ReelplexiPage, type ReelplexiResult } from "./reelplexi";
import { reelplexiSignature } from "./reelplexi-signing.server";

const SITE = "https://freshteachers.technology";
async function request(path: string, method: "GET" | "POST" = "GET"): Promise<ReelplexiResult<unknown>> {
  const key = process.env["REELPLEXI_API_KEY"];
  if (!key) return { ok: false, status: 503, error: "Reelplexi is not connected yet. Your other movies remain available." };
  const url = `https://api.reelplexi.com/v1${path}`;
  // A request without a signature is never sent: an unsigned live key is what gets a server blocked.
  let signed: Record<string, string> | null = null;
  try { signed = await reelplexiSignature(method, new URL(url).pathname); } catch { /* Treated as not set up. */ }
  if (!signed) return { ok: false, status: 503, error: "Reelplexi request signing is not set up yet. Your other movies remain available." };
  try {
    const response = await fetch(url, { method, redirect: "error", signal: AbortSignal.timeout(15000),
      headers: { "X-API-Key": key, Accept: "application/json", Origin: SITE, Referer: `${SITE}/`, ...signed } });
    if (!response.ok) {
      // Do not log provider bodies: they can contain credentials or signed media addresses.
      let blocked = false, origin = false;
      try {
        const text = await response.text();
        blocked = /\b1010\b/.test(text);
        origin = /forbidden_origin|not authorized/i.test(text);
      } catch { /* Status is sufficient for other failures. */ }
      return { ok: false, status: response.status, error: blocked ? "Reelplexi’s security service blocked this server. The provider needs to allow access."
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
export async function listReelplexi({ page, q }: { page: number; q: string }): Promise<ReelplexiResult<ReelplexiPage>> {
  const params = new URLSearchParams({ page: String(page), per_page: "24" });
  if (q) params.set("q", q);
  const result = await request(`${q ? "/movies/search" : "/movies"}?${params}`);
  return result.ok ? { ok: true, data: reelplexiPage(result.data, page) } : result;
}
export async function detailReelplexi(id: string): Promise<ReelplexiResult<ReelplexiMovie>> {
  const result = await request(`/movies/${id}`);
  if (!result.ok) return result;
  const body = result.data as Record<string, unknown> | null;
  const movie = reelplexiMovie(body?.["data"] ?? body);
  return movie ? { ok: true, data: movie } : { ok: false, status: 404, error: "This Reelplexi movie is no longer available." };
}
/** A fresh short-lived player link per press; never cached, and never the ?key= form. */
export async function playReelplexi(id: string): Promise<ReelplexiResult<{ url: string }>> {
  const result = await request(`/embed/token?content_id=${id}&content_type=movie`, "POST");
  if (!result.ok) return result;
  const url = safeReelplexiEmbed(result.data);
  return url ? { ok: true, data: { url } } : { ok: false, status: 502, error: "Reelplexi did not provide a safe temporary player link." };
}
/** A fresh signed file link per press; these expire, so they are never stored. */
export async function downloadReelplexi(id: string): Promise<ReelplexiResult<{ url: string }>> {
  const result = await request(`/download/movie/${id}`);
  if (!result.ok) return result.status === 403 ? { ...result, error: "Downloads are not included for this movie on the current Reelplexi plan." } : result;
  const url = safeReelplexiDownload(result.data);
  return url ? { ok: true, data: { url } } : { ok: false, status: 502, error: "Reelplexi did not provide a safe download link." };
}
