import { useEffect, useRef, useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { isDirectFileDownload, songDownloadUrls } from '@/lib/music/download';
import { downloadLink, needsDirectDownloadLink } from '@/lib/download-file';
import type { MusicTrack } from '@/lib/music/types';

/** Starts the attachment download in a hidden frame so the page (and playback) stays put. */
function startDownload(url: string) {
  const frame = document.createElement('iframe');
  frame.style.display = 'none';
  frame.src = url;
  document.body.appendChild(frame);
  window.setTimeout(() => frame.remove(), 60_000);
}

/** Cross-site links ignore the download attribute, so fetch the file and save it locally. */
async function saveFile(urls: string[], title: string) {
  for (const [index, url] of urls.entries()) {
    if (!isDirectFileDownload(url)) { startDownload(url); return; }
    try {
      const ext = /\.(mp3|m4a|wav|ogg|aac)$/i.exec(new URL(url).pathname)?.[0] ?? '.mp3';
      const filename = `${title.replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'song'}${ext}`;
      if (needsDirectDownloadLink()) {
        // A WebView cannot retry a failed system download, so verify a stored copy before handing it over.
        if (urls.length > 1) {
          const probe = await fetch(url, { method: 'HEAD' });
          if (!probe.ok) continue;
        }
        downloadLink(url, filename);
        return;
      }
      const response = await fetch(url);
      if (!response.ok) continue;
      const blob = await response.blob();
      const href = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = href;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(href), 60_000);
      return;
    } catch { /* Try the next source. */ }
  }
  const last = urls.at(-1);
  if (last) startDownload(last);
}

export function DownloadButton({ track, player = false, iconOnly = false }: { track: MusicTrack; player?: boolean; iconOnly?: boolean }) {
  const urls = songDownloadUrls(track);
  const url = urls[0];
  const label = `Download ${track.title}`;
  const [downloading, setDownloading] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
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
      if (isDirectFileDownload(url)) {
        void saveFile(urls, track.title).finally(() => setDownloading(false));
        return;
      }
      startDownload(url);
      timer.current = window.setTimeout(() => setDownloading(false), 4000);
    }}
  >{content}</Button>;
}
