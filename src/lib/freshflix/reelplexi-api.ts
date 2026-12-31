import { reelplexiDetail, reelplexiDownload, reelplexiList, reelplexiPlay } from "./reelplexi.functions";
import type { ReelplexiMovie, ReelplexiPage, ReelplexiResult } from "./reelplexi";

const STATIC = String(import.meta.env["VITE_PUBLIC_SITE_URL"] ?? "").includes("github.io") || import.meta.env["VITE_GITHUB_PAGES"] === "true";
async function pages<T>(params: Record<string, string>, method = "GET"): Promise<ReelplexiResult<T>> {
  // GitHub Pages has no private-key runtime. Only the owner's published app holds the key.
  const origin = import.meta.env["VITE_REELPLEXI_ORIGIN"] || "https://freshteachers.technology";
  const url = new URL("/api/public/reelplexi", origin);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  try {
    const response = await fetch(url, { method });
    if (!response.ok) return { ok: false, status: response.status, error: "The published Reelplexi connection is unavailable. Your other movies remain available." };
    return await response.json() as ReelplexiResult<T>;
  } catch { return { ok: false, status: 503, error: "The published Reelplexi connection could not be reached." }; }
}
export const getReelplexiMovies = (page: number, q = "") => STATIC ? pages<ReelplexiPage>({ action: "list", page: String(page), q }) : reelplexiList({ data: { page, q } });
export const getReelplexiMovie = (id: string) => STATIC ? pages<ReelplexiMovie>({ action: "detail", id }) : reelplexiDetail({ data: { id } });
export const getReelplexiPlayer = (id: string, mode: "stream" | "embed" = "stream") => STATIC ? pages<{ url: string; mode: "stream" | "embed" }>({ action: "play", id, mode }, "POST") : reelplexiPlay({ data: { id, mode } });
export const getReelplexiDownload = (id: string) => STATIC ? pages<{ url: string }>({ action: "download", id }, "POST") : reelplexiDownload({ data: { id } });
