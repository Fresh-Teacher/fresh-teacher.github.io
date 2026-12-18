import { withCloudflareImages } from "@/lib/cloudflare-media";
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
  // Saved posters and lesson thumbnails load from storage first; the original stays as the next choice.
  return withCloudflareImages(candidates.filter((src): src is string => Boolean(src)));
}