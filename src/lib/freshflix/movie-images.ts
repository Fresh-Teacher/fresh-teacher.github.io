export function movieImageSources(movie: {
  kind: "movie" | "tv";
  title: string;
  year: string;
  poster: string | null;
  backdrop: string | null;
  /** Catalog thumbnail fallback, attached server-side. */
  thumbnail?: string;
}, landscape = false): string[] {
  const thumbnail = movie.thumbnail ?? null;
  const candidates = landscape ? [movie.backdrop, movie.poster, thumbnail] : [movie.poster, thumbnail];
  return [...new Set(candidates.filter((src): src is string => Boolean(src)))];
}