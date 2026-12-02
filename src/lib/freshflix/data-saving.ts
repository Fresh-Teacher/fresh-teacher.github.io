/** Keep high-DPR phones from selecting desktop-size catalog posters. */
const TMDB_SIZE = /\/t\/p\/(?:w\d+|original)\//;
export function posterSrcSet(src: string): string | undefined {
  if (!src.startsWith("https://image.tmdb.org/") || !TMDB_SIZE.test(src)) return undefined;
  return `${src.replace(TMDB_SIZE, "/t/p/w185/")} 185w, ${src.replace(TMDB_SIZE, "/t/p/w342/")} 342w`;
}
export const REMOTE_SEARCH_DELAY_MS = 400;
export const canSearchRemote = (query: string) => query.trim().length >= 2;
export const HOME_SHELF_BATCH = 2;