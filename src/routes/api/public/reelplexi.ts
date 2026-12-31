import { createFileRoute } from "@tanstack/react-router";
import { reelplexiId, reelplexiInput } from "@/lib/freshflix/reelplexi";
import { detailReelplexi, downloadReelplexi, listReelplexi, playReelplexi } from "@/lib/freshflix/reelplexi.server";

function cors(request: Request): Headers | null {
  const origin = request.headers.get("Origin");
  if (origin && ![new URL(request.url).origin, "https://fresh-teacher.github.io", "https://freshteachers.technology", "https://www.freshteachers.technology"].includes(origin)) return null;
  const headers = new Headers({ Vary: "Origin", "Cache-Control": "no-store" });
  if (origin) headers.set("Access-Control-Allow-Origin", origin);
  headers.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  return headers;
}
async function handle(request: Request) {
  const headers = cors(request);
  if (!headers) return new Response("Origin not allowed", { status: 403 });
  const p = new URL(request.url).searchParams, action = p.get("action"), site = request.headers.get("Origin") ?? "";
  // Deliberately public movie metadata/playback only: no account endpoints, arbitrary paths, uploads or keys.
  if (action === "list" && request.method === "GET") {
    const data = reelplexiInput.safeParse({ page: Number(p.get("page") ?? 1), q: p.get("q") ?? "" });
    if (data.success) return Response.json(await listReelplexi(data.data, site), { headers });
  } else if ((action === "detail" && request.method === "GET") || ((action === "play" || action === "download") && request.method === "POST")) {
    const data = reelplexiId.safeParse({ id: p.get("id") });
    if (data.success) return Response.json(action === "play" ? await playReelplexi(data.data.id, p.get("mode") === "embed" ? "embed" : "stream", { origin: site, agent: request.headers.get("User-Agent") ?? "" }) : action === "download" ? await downloadReelplexi(data.data.id, site) : await detailReelplexi(data.data.id, site), { headers });
  }
  return Response.json({ ok: false, error: "Invalid movie request", status: 400 }, { status: 400, headers });
}
export const Route = createFileRoute("/api/public/reelplexi")({
  staticData: { sitemap: false },
  server: { handlers: { GET: ({ request }) => handle(request), POST: ({ request }) => handle(request), OPTIONS: ({ request }) => {
    const headers = cors(request);
    return new Response(null, { status: headers ? 204 : 403, ...(headers ? { headers } : {}) });
  } } },
});