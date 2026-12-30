import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js';
import { CLOUDFLARE_IMAGE_BASE, cloudflareAssetUrl } from '@/lib/cloudflare-media';

// The migration preserves the baked artwork's original SHA-256 filenames.
const artworkBase = `${CLOUDFLARE_IMAGE_BASE}/music/artwork`;
const radio = 'https://raw.githubusercontent.com/Fresh-Teacher/Fresh-Teacher-s-Radio/main/logo.png';
// These eight catalogue images have no saved copy in the pinned version.
const originalsOnly = new Set([
  'https://cdn.howwe.ug/_arts_/_180_/howwe_1589750416.webp',
  'https://cdn.howwe.ug/_arts_/_180_/howwe_1590624246.webp',
  'https://cdn.howwe.ug/_arts_/_180_/howwe_1605775763.webp',
  'https://cdn.howwe.ug/_arts_/_180_/howwe_1607410117.webp',
  'https://cdn.howwe.ug/_arts_/_180_/howwe_1619481827.webp',
  'https://cdn.howwe.ug/_arts_/_180_/howwe_king-idiman_1571898540.jpg',
  'https://cdn.howwe.ug/_sng_cvrs_/_180_/no_cover_1573897929.png',
  'https://cdn.howwe.ug/_sng_cvrs_/nva-uganda-1785940655.webp',
]);
// Bound memory on long browsing sessions; repeated renders need no extra hashing.
const recent = new Map<string, string>();
const cacheLimit = 256;

/** Saved filenames are the first 24 hex characters of SHA-256 of the original URL. */
export function resolveArtwork(source: string): string {
  const confirmed = cloudflareAssetUrl(source);
  if (confirmed !== source) return confirmed;
  if (originalsOnly.has(source) || (!source.startsWith('https://cdn.howwe.ug/') && !source.startsWith('https://www.djerycom.ug/') && source !== radio)) return source;
  const cached = recent.get(source);
  if (cached) return cached;
  const saved = `${artworkBase}/${bytesToHex(sha256(utf8ToBytes(source))).slice(0, 24)}.webp`;
  if (recent.size >= cacheLimit) {
    const oldest = recent.keys().next().value;
    if (oldest !== undefined) recent.delete(oldest);
  }
  recent.set(source, saved);
  return saved;
}

/** A storage outage can still use the original image, then the existing placeholder. */
export function artworkFallback(source: string, current: string): string | undefined {
  return current !== source && resolveArtwork(source) === current ? source : undefined;
}