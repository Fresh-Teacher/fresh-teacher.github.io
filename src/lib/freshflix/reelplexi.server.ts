import { reelplexiMovie, reelplexiPage, safeReelplexiEmbed, type ReelplexiMovie, type ReelplexiPage, type ReelplexiResult } from "./reelplexi";

async function request(path: string, method = "GET"): Promise<ReelplexiResult<unknown>> {
  const key = process.env["STRIPE_LIVE_API_KEY"];
  if (!key) return { ok: false, status: 503, error: "Reelplexi is not connected yet. Your other movies remain available." };
  try {
    const response = await fetch(`https://api.reelplexi.com/v1${path}`, { method, redirect: "error", headers: { "X-API-Key": key, Accept: "application/json" }, signal: AbortSignal.timeout(15000) });
    if (!response.ok) {
      // Do not log provider bodies: they can contain credentials or signed media addresses.
      let blocked = false;
      try { const body = await response.json() as Record<string, unknown>; blocked = body["error_code"] === 1010; } catch { /* Status is sufficient for other failures. */ }
      return { ok: false, status: response.status, error: blocked ? "Reelplexi’s security service blocked this server. The provider needs to allow access." : response.status === 401 ? "Reelplexi did not accept the saved API key." : response.status === 403 ? "Reelplexi refused access. Check your key restrictions and plan permissions." : response.status === 404 ? "This Reelplexi movie is no longer available." : response.status === 429 ? "Reelplexi’s usage limit has been reached. Please try again later." : "Reelplexi is temporarily unavailable. Your other movies remain available." };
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
export async function playReelplexi(id: string): Promise<ReelplexiResult<{ url: string }>> {
  const result = await request(`/embed/token?content_id=${id}&content_type=movie`, "POST");
  if (!result.ok) return result;
  const url = safeReelplexiEmbed(result.data);
  return url ? { ok: true, data: { url } } : { ok: false, status: 502, error: "Reelplexi did not provide a safe temporary player link." };
}