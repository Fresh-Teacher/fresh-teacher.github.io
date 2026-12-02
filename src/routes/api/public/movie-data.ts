import { createFileRoute } from "@tanstack/react-router";
import { allowedMovieDataRequest } from "@/lib/freshflix/pages-data-policy";

export const Route = createFileRoute("/api/public/movie-data")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async ({ request }) => {
        // Public catalog data only; this endpoint never reads account data.
        const origin = request.headers.get("Origin");
        const sameOrigin = new URL(request.url).origin;
        if (origin && origin !== sameOrigin && origin !== "https://fresh-teacher.github.io") {
          return new Response("Origin not allowed", { status: 403 });
        }
        const headers = new Headers({ "Content-Type": "application/json", Vary: "Origin" });
        if (origin) headers.set("Access-Control-Allow-Origin", origin);
        const url = new URL(request.url);
        const path = url.searchParams.get("path") ?? "";
        url.searchParams.delete("path");
        if (!allowedMovieDataRequest(path, url.searchParams)) {
          return new Response(JSON.stringify({ error: "Invalid catalog request" }), { status: 400, headers });
        }
        const key = process.env["TMDB_API_KEY"];
        if (!key) return new Response(JSON.stringify({ error: "Movie data is unavailable" }), { status: 503, headers });
        const upstream = new URL(`https://api.themoviedb.org/3${path}`);
        upstream.search = url.searchParams.toString();
        upstream.searchParams.set("include_adult", "false");
        const authHeaders: Record<string, string> = { accept: "application/json" };
        if (key.length > 40) authHeaders["Authorization"] = `Bearer ${key}`;
        else upstream.searchParams.set("api_key", key);
        try {
          const result = await fetch(upstream, { headers: authHeaders });
          if (!result.ok) {
            return new Response(JSON.stringify({ error: "Movie data request failed" }), { status: 502, headers });
          }
          headers.set("Cache-Control", "public, max-age=600");
          return new Response(await result.text(), { headers });
        } catch {
          return new Response(JSON.stringify({ error: "Movie data is unavailable" }), { status: 502, headers });
        }
      },
    },
  },
});