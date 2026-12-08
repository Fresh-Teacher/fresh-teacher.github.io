import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js';

// Pin the version containing the covers so removing local files cannot break links.
const artworkBase = 'https://cdn.jsdelivr.net/gh/Fresh-Teacher/remix-of-uga-melody-market@90c71f5fff7e7ee759cc4c5dc357fadcf88229bf/public';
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
  if (originalsOnly.has(source) || (!source.startsWith('https://cdn.howwe.ug/') && !source.startsWith('https://www.djerycom.ug/') && source !== radio)) return source;
  const cached = recent.get(source);
  if (cached) return cached;
  const saved = `${artworkBase}/assets/artwork/${bytesToHex(sha256(utf8ToBytes(source))).slice(0, 24)}.webp`;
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