import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { DownloadButton } from '@/components/music/DownloadButton';
import { cloudflareSongUrl } from '@/lib/cloudflare-media';
import { isDirectFileDownload, songDownloadUrls } from '@/lib/music/download';
import type { MusicTrack } from '@/lib/music/types';

const howweAudio = 'https://www.howwe.ug/_fxs_/_upls_/_sngs_/nakupenda-1000voices-howwe-1545227742.mp3';
const track: MusicTrack = { id: '19658-0', artistId: 'voices', title: 'Nakupenda', artist: '1000Voices', cover: '', audioUrl: howweAudio };
const providerUrl = 'https://www.howwe.ug/download/song/19658';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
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

  it('keeps Fresh Teacher GitHub audio as a direct download', () => {
    const audioUrl = 'https://raw.githubusercontent.com/Fresh-Teacher/Fresh-Teacher-s-Radio/main/song.mp3';
    expect(songDownloadUrls({ id: 'local-0', audioUrl })).toEqual([audioUrl]);
  });
});

describe('song download button', () => {
  it('saves the Cloudflare MP3 under the song title', async () => {
    const stored = cloudflareSongUrl(howweAudio);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, blob: async () => new Blob(['audio'], { type: 'audio/mpeg' }) }));
    vi.stubGlobal('URL', class extends URL {
      static override createObjectURL = vi.fn(() => 'blob:cloudflare/song');
      static override revokeObjectURL = vi.fn();
    });
    const clicked: HTMLAnchorElement[] = [];
    document.addEventListener('click', event => {
      if (event.target instanceof HTMLAnchorElement) { event.preventDefault(); clicked.push(event.target); }
    });

    render(<DownloadButton track={track} />);
    fireEvent.click(screen.getByRole('button', { name: 'Download Nakupenda' }));

    await waitFor(() => expect(clicked).toHaveLength(1));
    expect(fetch).toHaveBeenCalledWith(stored);
    expect(clicked[0]?.download).toBe('Nakupenda.mp3');
    expect(clicked[0]?.href).toBe('blob:cloudflare/song');
    expect(document.querySelector('iframe')).toBeNull();
  });

  it('uses the original provider when the stored MP3 is missing', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }));
    render(<DownloadButton track={track} />);
    fireEvent.click(screen.getByRole('button', { name: 'Download Nakupenda' }));

    await waitFor(() => expect(document.querySelector('iframe')?.src).toBe(providerUrl));
    expect(fetch).toHaveBeenCalledWith(cloudflareSongUrl(howweAudio));
  });

  it('checks storage before handing an Android app the direct MP3 address', async () => {
    const stored = cloudflareSongUrl(howweAudio);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true }));
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (Linux; Android 13; wv) AppleWebKit/537.36 Version/4.0 Chrome/120.0.0.0 Mobile Safari/537.36');
    const clicked: HTMLAnchorElement[] = [];
    document.addEventListener('click', event => {
      if (event.target instanceof HTMLAnchorElement) { event.preventDefault(); clicked.push(event.target); }
    });

    render(<DownloadButton track={track} />);
    fireEvent.click(screen.getByRole('button', { name: 'Download Nakupenda' }));

    await waitFor(() => expect(clicked).toHaveLength(1));
    expect(fetch).toHaveBeenCalledWith(stored, { method: 'HEAD' });
    expect(clicked[0]?.href).toBe(stored);
    expect(clicked[0]?.download).toBe('Nakupenda.mp3');
  });
});
