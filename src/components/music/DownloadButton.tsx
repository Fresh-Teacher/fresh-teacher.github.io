import { useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { isDirectFileDownload, songDownloadUrls } from '@/lib/music/download';
import { downloadLink } from '@/lib/download-file';
import { storedSongDownloadUrl } from '@/lib/music/song-file';
import type { MusicTrack } from '@/lib/music/types';

/** Hands a web address to the browser or Android download manager; never buffers the song. */
async function saveFile(urls: string[], title: string) {
  for (const url of urls) {
    const ext = /\.(mp3|m4a|wav|ogg|aac)$/i.exec(new URL(url).pathname)?.[0] ?? '.mp3';
    const filename = `${title.replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'song'}${ext}`;
    if (isDirectFileDownload(url) && urls.length > 1) {
      try {
        // Check a stored copy before choosing it, while keeping the provider address as a fallback.
        const probe = await fetch(url, { method: 'HEAD' });
        if (!probe.ok) continue;
      } catch { continue; }
    }
    downloadLink(storedSongDownloadUrl(url, filename), filename);
    return;
  }
}

export function DownloadButton({ track, player = false, iconOnly = false }: { track: MusicTrack; player?: boolean; iconOnly?: boolean }) {
  const urls = songDownloadUrls(track);
  const url = urls[0];
  const label = `Download ${track.title}`;
  const [downloading, setDownloading] = useState(false);
  const idleText = player ? 'Download' : 'Download song';
  const content = downloading
    ? <><Loader2 className="animate-spin" />{!iconOnly && <span>Downloading…</span>}</>
    : <><Download />{!iconOnly && <span>{idleText}</span>}</>;
  const className = iconOnly ? 'song-icon-control' : player ? 'player-control' : '';
  const variant = player || iconOnly ? 'ghost' : 'outline';
  if (!url) return <Button variant={variant} size={iconOnly ? 'icon' : 'default'} className={className} disabled aria-label={label} title="Download unavailable">{content}</Button>;
  return <Button
    type="button"
    variant={variant}
    size={iconOnly ? 'icon' : 'default'}
    className={className}
    aria-label={downloading ? `Downloading ${track.title}` : label}
    aria-busy={downloading}
    title={label}
    disabled={downloading}
    onClick={() => {
      setDownloading(true);
      void saveFile(urls, track.title).finally(() => setDownloading(false));
    }}
  >{content}</Button>;
}
