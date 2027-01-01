const PUBLIC_CATALOG_ORIGINS = new Set([
  "https://fresh-teacher.github.io",
  "https://freshteachers.technology",
  "https://www.freshteachers.technology",
]);

/** The static catalog may read public movie data from its own site or the published backend. */
export function allowedMovieDataOrigin(origin: string | null, requestUrl: string) {
  return !origin || origin === new URL(requestUrl).origin || PUBLIC_CATALOG_ORIGINS.has(origin);
}

/** Only public, read-only catalog requests may cross the static-hosting boundary. */
export function allowedMovieDataRequest(path: string, params: URLSearchParams) {
  const allowedPath = /^\/(?:trending\/(?:all|movie|tv)\/(?:day|week)|(?:movie|tv)\/(?:popular|top_rated|now_playing|upcoming|on_the_air|airing_today)|discover\/(?:movie|tv)|search\/(?:movie|multi)|(?:movie|tv)\/[1-9]\d*(?:\/videos)?)$/.test(path);
  if (!allowedPath) return false;
  const allowedParams = new Set([
    "query", "year", "include_adult", "with_genres", "sort_by",
    "page", "vote_count.gte", "append_to_response",
  ]);
  for (const [key, value] of params) {
    if (!allowedParams.has(key) || value.length > 100) return false;
    if (key === "page" && (!/^\d+$/.test(value) || Number(value) < 1 || Number(value) > 500)) return false;
    if (key === "include_adult" && value !== "false") return false;
    if (key === "append_to_response" && value !== "videos,credits,similar") return false;
  }
  return true;
}