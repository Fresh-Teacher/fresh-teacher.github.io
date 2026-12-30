import bakedImages from "@/data/freshflix/baked-images.json";
import { toRemoteAssetUrl } from "@/lib/remote-assets";

const localImages: Readonly<Record<string, string>> = bakedImages;

/** Compact TMDB paths are expanded only at the presentation boundary. */
export type CatalogMetadata = {
  overview?: string;
  director?: string;
  genres?: string[];
  cast?: Array<{ name: string; profile?: string | null; character?: string }>;
  rating?: number;
  voteCount?: number;
  runtime?: string;
  tagline?: string;
  poster?: string | null;
  backdrop?: string | null;
  trailerKey?: string;
  tmdbId?: number;
};

export function metadataImage(value: string | null | undefined, size: "w500" | "w1280" | "w185"): string | null {
  if (!value) return null;
  if (/^\/local-media\/[a-zA-Z0-9/._-]+$/.test(value) && !value.includes("..")) return toRemoteAssetUrl(value);
  if (/^https:\/\//.test(value)) return toRemoteAssetUrl(localImages[value] ?? value);
  if (/^\/[a-zA-Z0-9._-]+$/.test(value)) {
    const url = `https://image.tmdb.org/t/p/${size}${value}`;
    return toRemoteAssetUrl(localImages[url] ?? url);
  }
  return null;
}