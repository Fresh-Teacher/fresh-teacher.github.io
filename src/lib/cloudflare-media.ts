import { sha1 } from '@noble/hashes/legacy.js';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js';
import confirmedMediaPaths from '@/data/cloudflare-media-paths.json';
import confirmedLogos from '@/data/cloudflare-stored-logos.json';

// Keys must stay identical to scripts/r2-migration/migrate-images.mjs of the migration project.
export const CLOUDFLARE_MUSIC_BASE = 'https://pub-c4490965054a47848aebc93781fbb89f.r2.dev';
export const CLOUDFLARE_IMAGE_BASE = 'https://pub-7b75faf17883423fb426cb533f205a42.r2.dev';

const MEDIA_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg', '.ico', '.avif', '.mp3', '.wav', '.m4a', '.aac', '.ogg']);
const SONG_HOSTS = new Set(['www.howwe.ug', 'www.djerycom.ug']);
const ASSETS_MEDIA = 'https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/';
const confirmedMedia = new Set(confirmedMediaPaths);
const alternateMediaPaths: Record<string, string> = {
  '79d2032b-1bc2-4c6e-94c1-3d4919879d0a/tertiary-cover.jpg': 'tertiary-cover.jpg',
  '51e37768-6508-42bd-83a7-40a29d3bfa7e/google-drive.webp': 'google-drive.webp',
};

/** Only switch copies confirmed in the public bucket; unuploaded files retain their source. */
export function cloudflareAssetUrl(source: string): string {
  const logo = (confirmedLogos as Record<string, string>)[source];
  if (logo) return logo;
  if (!source.startsWith(ASSETS_MEDIA)) return source;
  const path = source.slice(ASSETS_MEDIA.length);
  const alternate = alternateMediaPaths[path];
  if (alternate) return `${CLOUDFLARE_IMAGE_BASE}/media/${alternate}`;
  if (path.startsWith('movies/') || path.startsWith('series/') || !confirmedMedia.has(path)) return source;
  return `${CLOUDFLARE_IMAGE_BASE}/media/${path}`;
}
const LESSON_THUMBNAIL = /^https:\/\/i\.ytimg\.com\/vi\/([A-Za-z0-9_-]{6,20})\/mqdefault\.jpg$/;
const IMAGE_PREFIXES = { radio: 'radio/stations/', tv: 'tv/channels/', cast: 'movies/cast/' } as const;

/** Images whose address alone does not say which stored folder holds them. */
export type StoredImageKind = keyof typeof IMAGE_PREFIXES;

function hashedKey(prefix: string, source: string) {
  let extension = '';
  try { extension = new URL(source).pathname.match(/\.[^./]+$/)?.[0].toLowerCase() ?? ''; } catch { /* No extension. */ }
  return `${prefix}${bytesToHex(sha1(utf8ToBytes(source))).slice(0, 20)}${MEDIA_EXTENSIONS.has(extension) ? extension : ''}`;
}

/** The stored copy of a catalogue song, or null for audio that was never migrated (live streams, other hosts). */
export function cloudflareSongUrl(source: string) {
  try {
    const url = new URL(source);
    if (url.protocol !== 'https:' || !SONG_HOSTS.has(url.hostname)) return null;
  } catch { return null; }
  return `${CLOUDFLARE_MUSIC_BASE}/${hashedKey('tracks/', source)}`;
}

/** The stored copy of a picture, or null when the address belongs to no migrated collection. */
export function cloudflareImageUrl(source: string, kind?: StoredImageKind) {
  if (!source.startsWith('https://')) return null;
  if (source.startsWith(ASSETS_MEDIA)) {
    const path = source.slice(ASSETS_MEDIA.length);
    return /^[a-zA-Z0-9/._-]+$/.test(path) && !path.includes('..') ? `${CLOUDFLARE_IMAGE_BASE}/media/${path}` : null;
  }
  const lesson = LESSON_THUMBNAIL.exec(source)?.[1];
  if (lesson) return `${CLOUDFLARE_IMAGE_BASE}/lessons/thumbnails/${lesson}.jpg`;
  return kind ? `${CLOUDFLARE_IMAGE_BASE}/${hashedKey(IMAGE_PREFIXES[kind], source)}` : null;
}

/** Stored copy first, then the original address, so a missing copy is never visible. */
export function withCloudflareImages(sources: string[], kind?: StoredImageKind) {
  return [...new Set(sources.flatMap(source => {
    const stored = cloudflareImageUrl(source, kind);
    return stored ? [stored, source] : [source];
  }))];
}
