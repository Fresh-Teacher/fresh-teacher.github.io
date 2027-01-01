import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { DownloadButton } from '@/components/music/DownloadButton';
import { cloudflareSongUrl } from '@/lib/cloudflare-media';
import { isDirectFileDownload, songDownloadUrls } from '@/lib/music/download';
import { storedSongDownloadUrl } from '@/lib/music/song-file';
import type { MusicTrack } from '@/lib/music/types';

const howweAudio = 'https://www.howwe.ug/_fxs_/_upls_/_sngs_/nakupenda-1000voices-howwe-1545227742.mp3';
const track: MusicTrack = { id: '19658-0', artistId: 'voices', title: 'Nakupenda', artist: '1000Voices', cover: '', audioUrl: howweAudio };
const providerUrl = 'https://www.howwe.ug/download/song/19658';
const createObjectURL = vi.fn(() => 'blob:must-not-be-used');
let stopWatching: (() => void) | undefined;

function watchClicks() {
  const clicked: HTMLAnchorElement[] = [];
  const listener = (event: MouseEvent) => {
    if (event.target instanceof HTMLAnchorElement) { event.preventDefault(); clicked.push(event.target); }
  };
  document.addEventListener('click', listener);
  stopWatching = () => document.removeEventListener('click', listener);
  return clicked;
}

afterEach(() => {
  stopWatching?.();
  stopWatching = undefined;
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  createObjectURL.mockClear();
  document.querySelectorAll('iframe').forEach(frame => frame.remove());
});

describe('song download sources', () => {
  it('offers the stored MP3 before the Howwe download page', () => {
    expect(songDownloadUrls(track)).toEqual([cloudflareSongUrl(howweAudio), providerUrl]);
    expect(isDirectFileDownload(cloudflareSongUrl(howweAudio) ?? '')).toBe(true);
    expect(isDirectFileDownload(providerUrl)).toBe(false);
  });

  it('offers the stored MP3 before the Djerycom download page', () => {
    const audioUrl = 'https://www.djerycom.ug/uploads/mp3/artist-song.mp3';
    const urls = songDownloadUrls({ id: '123-4', audioUrl });
    expect(urls).toEqual([
      cloudflareSongUrl(audioUrl),
      `https://www.djerycom.ug/download?${new URLSearchParams({ link: 'uploads/mp3/artist-song.mp3', id: '123' })}`,
    ]);
  });

  it('keeps stored MP3 downloads direct on the custom static domain', () => {
    const stored = cloudflareSongUrl(howweAudio);
    vi.stubEnv('VITE_PUBLIC_SITE_URL', 'https://freshteachers.technology');
    vi.stubEnv('VITE_GITHUB_PAGES', 'true');
    expect(storedSongDownloadUrl(stored!, 'Nakupenda.mp3')).toBe(stored);
  });

  it('keeps Fresh Teacher GitHub audio as a direct download', () => {
    const audioUrl = 'https://raw.githubusercontent.com/Fresh-Teacher/Fresh-Teacher-s-Radio/main/song.mp3';
    expect(songDownloadUrls({ id: 'local-0', audioUrl })).toEqual([audioUrl]);
  });
});

describe('song download button', () => {
  it('hands the stored MP3 address to the browser without creating a blob', async () => {
    const stored = cloudflareSongUrl(howweAudio);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 200 })));
    vi.stubGlobal('URL', class extends URL {
      static override createObjectURL = createObjectURL;
      static override revokeObjectURL = vi.fn();
    });
    const clicked = watchClicks();

    render(<DownloadButton track={track} />);
    fireEvent.click(screen.getByRole('button', { name: 'Download Nakupenda' }));

    await waitFor(() => expect(clicked).toHaveLength(1));
    expect(fetch).toHaveBeenCalledWith(stored, { method: 'HEAD' });
    expect(clicked[0]?.download).toBe('Nakupenda.mp3');
    expect(clicked[0]?.href).toBe(new URL(storedSongDownloadUrl(stored!, 'Nakupenda.mp3'), window.location.href).href);
    expect(createObjectURL).not.toHaveBeenCalled();
    expect(document.querySelector('iframe')).toBeNull();
  });

  it('uses the provider download link when the stored MP3 is missing', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 404 })));
    const clicked = watchClicks();
    render(<DownloadButton track={track} />);
    fireEvent.click(screen.getByRole('button', { name: 'Download Nakupenda' }));

    await waitFor(() => expect(clicked).toHaveLength(1));
    expect(fetch).toHaveBeenCalledWith(cloudflareSongUrl(howweAudio), { method: 'HEAD' });
    expect(clicked[0]?.href).toBe(providerUrl);
    expect(document.querySelector('iframe')).toBeNull();
  });

  it('uses the same direct MP3 link in an Android WebView', async () => {
    const stored = cloudflareSongUrl(howweAudio);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 200 })));
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (Linux; Android 13; wv) AppleWebKit/537.36 Version/4.0 Chrome/120.0.0.0 Mobile Safari/537.36');
    const clicked = watchClicks();

    render(<DownloadButton track={track} />);
    fireEvent.click(screen.getByRole('button', { name: 'Download Nakupenda' }));

    await waitFor(() => expect(clicked).toHaveLength(1));
    expect(clicked[0]?.href).toBe(new URL(storedSongDownloadUrl(stored!, 'Nakupenda.mp3'), window.location.href).href);
    expect(clicked[0]?.download).toBe('Nakupenda.mp3');
    expect(createObjectURL).not.toHaveBeenCalled();
  });

  it('uses a direct GitHub audio link without a storage check', async () => {
    const audioUrl = 'https://raw.githubusercontent.com/Fresh-Teacher/Fresh-Teacher-s-Radio/main/song.mp3';
    vi.stubGlobal('fetch', vi.fn());
    const clicked = watchClicks();
    render(<DownloadButton track={{ id: 'local-0', artistId: 'local', title: 'Local song', artist: 'Local', cover: '', audioUrl }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Download Local song' }));

    await waitFor(() => expect(clicked).toHaveLength(1));
    expect(clicked[0]?.href).toBe(audioUrl);
    expect(fetch).not.toHaveBeenCalled();
  });
});
