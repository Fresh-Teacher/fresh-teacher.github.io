import { z } from "zod";

export const reelplexiInput = z.object({
  page: z.number().int().min(1).max(500).default(1),
  q: z.string().trim().max(120).default(""),
});
export const reelplexiPlayInput = z.object({ id: z.string().regex(/^[1-9]\d{0,11}$/), mode: z.enum(["stream", "embed"]).default("stream") });
export const reelplexiId = z.object({ id: z.string().regex(/^[1-9]\d{0,11}$/) });
export type ReelplexiMovie = {
  id: string; title: string; poster: string | null; year: string;
  overview: string; genres: string[]; vj: string;
  /** The same film voiced by other VJs, as the provider lists them. */
  versions: { id: string; vj: string }[];
};
export type ReelplexiPage = { items: ReelplexiMovie[]; page: number; nextPage: number | null };
export type ReelplexiResult<T> = { ok: true; data: T } | { ok: false; error: string; status: number };

const record = (v: unknown): Record<string, unknown> => v && typeof v === "object" && !Array.isArray(v) ? v as Record<string, unknown> : {};
const text = (v: unknown) => typeof v === "string" ? v : "";
export function reelplexiVersions(value: unknown): { id: string; vj: string }[] {
  return (Array.isArray(value) ? value : []).slice(0, 30).map(record)
    .map(x => ({ id: String(x["id"] ?? ""), vj: text(x["vj"]).trim() }))
    .filter(x => x.vj && reelplexiId.safeParse({ id: x.id }).success);
}
/** Only public movie metadata leaves the server, never provider account data or stream credentials. */
export function reelplexiMovie(value: unknown): ReelplexiMovie | null {
  const v = record(value), id = String(v["id"] ?? "");
  if (!reelplexiId.safeParse({ id }).success || !text(v["title"]).trim()) return null;
  let poster: string | null = null;
  try {
    const url = new URL(text(v["poster_url"]));
    if (url.protocol === "https:" && !url.username && !url.password && ![...url.searchParams.keys()].some(k => /key|token|auth|signature/i.test(k))) poster = url.href;
  } catch { /* Missing artwork uses the existing card fallback. */ }
  return { id, title: text(v["title"]), poster, year: text(v["release_date"]).slice(0, 4), overview: text(v["overview"]),
    genres: Array.isArray(v["genres"]) ? v["genres"].map(g => typeof g === "string" ? g : text(record(g)["name"])).filter(Boolean) : [], vj: text(v["vj"]), versions: reelplexiVersions(v["available_vj_versions"]) };
}
export function reelplexiPage(value: unknown, page: number): ReelplexiPage {
  const v = record(value), pagination = record(v["pagination"]);
  const items = (Array.isArray(v["data"]) ? v["data"] : []).slice(0, 24).map(reelplexiMovie).filter((m): m is ReelplexiMovie => m !== null);
  const pages = Number(pagination["total_pages"] ?? 0);
  return { items, page, nextPage: page < 500 && page < pages ? page + 1 : null };
}
export function safeReelplexiEmbed(value: unknown): string | null {
  try {
    const url = new URL(text(record(value)["embed_url"]));
    if (url.protocol !== "https:" || url.hostname !== "api.reelplexi.com" || url.username || url.password || !/^\/v1\/embed\/movie\/[1-9]\d*$/.test(url.pathname)) return null;
    if (!url.searchParams.get("token") || [...url.searchParams.keys()].some(k => /key/i.test(k))) return null;
    return url.href;
  } catch { return null; }
}
/** Temporary provider file links only: https, no login details, from Reelplexi or its file storage. */
export function safeReelplexiDownload(value: unknown): string | null {
  const v = record(value), inner = record(v["data"]);
  try {
    const url = new URL(text(v["download_url"]) || text(inner["download_url"]));
    const host = url.hostname;
    if (url.protocol !== "https:" || url.username || url.password) return null;
    if (!(host === "reelplexi.com" || host.endsWith(".reelplexi.com") || host.endsWith(".wasabisys.com"))) return null;
    if ([...url.searchParams.keys()].some(k => /^(key|api_key|authorization)$/i.test(k))) return null;
    return url.href;
  } catch { return null; }
}
/** Only Reelplexi's temporary signed video address can reach the player, never a key. */
export function safeReelplexiStream(value: unknown): string | null {
  const v = record(value), inner = record(v["data"]);
  try {
    const url = new URL(text(v["stream_url"]) || text(inner["stream_url"]));
    if (url.protocol !== "https:" || url.hostname !== "api.reelplexi.com" || url.username || url.password || url.pathname !== "/v1/stream/proxy") return null;
    if (!url.searchParams.get("token") || [...url.searchParams.keys()].some(k => /key/i.test(k))) return null;
    return url.href;
  } catch { return null; }
}
