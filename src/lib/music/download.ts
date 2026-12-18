import { CLOUDFLARE_MUSIC_BASE, cloudflareSongUrl } from '@/lib/cloudflare-media';
import type { MusicTrack } from './types';

const FRESH_TEACHER_PREFIX = '/Fresh-Teacher/Fresh-Teacher-s-Radio/';

/** Audio files can be fetched and named locally; provider download pages cannot. */
export function isDirectFileDownload(url: string): boolean {
  try {
    const u = new URL(url);
    if (u.origin === CLOUDFLARE_MUSIC_BASE && /^\/tracks\/[a-f0-9]{20}\.(?:mp3|wav|m4a|aac|ogg)$/.test(u.pathname)) return true;
    return u.protocol === 'https:' && u.hostname === 'raw.githubusercontent.com' && u.pathname.startsWith(FRESH_TEACHER_PREFIX);
  } catch { return false; }
}

function providerDownloadUrl(track: Pick<MusicTrack, 'id' | 'audioUrl'>): string | undefined {
  if (!track.audioUrl || isDirectFileDownload(track.audioUrl)) return track.audioUrl || undefined;
  const songId = /^(\d+)-\d+$/.exec(track.id)?.[1];
  if (!songId) return undefined;
  try {
    const audio = new URL(track.audioUrl);
    if (audio.protocol === 'https:' && audio.hostname === 'www.djerycom.ug' && audio.pathname.startsWith('/uploads/mp3/')) {
      return `https://www.djerycom.ug/download?${new URLSearchParams({link: decodeURIComponent(audio.pathname.slice(1)), id: songId})}`;
    }
    if (audio.protocol !== 'https:' || audio.hostname !== 'www.howwe.ug' || !audio.pathname.startsWith('/_fxs_/_upls_/_sngs_/')) return undefined;
    return `https://www.howwe.ug/download/song/${songId}`;
  } catch { return undefined; }
}

/** Stored MP3 first, then the provider's download address as a quiet backup. */
export function songDownloadUrls(track: Pick<MusicTrack, 'id' | 'audioUrl'>): string[] {
  if (!track.audioUrl) return [];
  const stored = cloudflareSongUrl(track.audioUrl);
  const provider = providerDownloadUrl(track);
  return [...new Set([stored, provider].filter((url): url is string => Boolean(url)))];
}

export function songDownloadUrl(track: Pick<MusicTrack, 'id' | 'audioUrl'>): string | undefined {
  return songDownloadUrls(track)[0];
}
