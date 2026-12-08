import type { MusicTrack } from './types';

const FRESH_TEACHER_PREFIX = '/Fresh-Teacher/Fresh-Teacher-s-Radio/';

/** Fresh Teacher audio is served straight from the GitHub repo, so the file itself is the download. */
export function isDirectFileDownload(url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && u.hostname === 'raw.githubusercontent.com' && u.pathname.startsWith(FRESH_TEACHER_PREFIX);
  } catch { return false; }
}

/** Catalog IDs retain the source song ID before their local index suffix. */
export function songDownloadUrl(track: Pick<MusicTrack, 'id' | 'audioUrl'>): string | undefined {
  if (!track.audioUrl) return undefined;
  if (isDirectFileDownload(track.audioUrl)) return track.audioUrl;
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
