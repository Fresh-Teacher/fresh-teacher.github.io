import { afterEach, describe, expect, it, vi } from 'vitest';
import { cloudflareDocumentUrl, resolveDocumentUrl } from '@/lib/cloudflare-documents';
import { cloudflareSongUrl, withCloudflareImages } from '@/lib/cloudflare-media';
import { isDirectFileDownload, resolveSongDownloadUrl, songDownloadUrl } from '@/lib/music/download';
import { downloadFile } from '@/lib/file-download';

const state = vi.hoisted(() => ({ verified: new Set<string>() }));
vi.mock('@/lib/cloudflare-verified', () => ({ isVerifiedCloudflareUrl: (url: string) => state.verified.has(url) }));
afterEach(() => { state.verified.clear(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('Phased Cloudflare migration', () => {
  const document = 'https://raw.githubusercontent.com/Fresh-Teacher/baby/HEAD/Notes.pdf';
  const song = { id: '123-0', audioUrl: 'https://www.howwe.ug/_fxs_/_upls_/_sngs_/example.mp3' };
  it('uses a verified document without a storage probe or external fallback', async () => {
    const stored = cloudflareDocumentUrl(document)!;
    state.verified.add(stored);
    const fetcher = vi.fn();
    expect(await resolveDocumentUrl(document, fetcher)).toBe(stored);
    expect(fetcher).not.toHaveBeenCalled();
  });
  it('never downloads the original of a verified document during an outage', async () => {
    const stored = cloudflareDocumentUrl(document)!;
    state.verified.add(stored);
    const fetcher = vi.fn().mockRejectedValue(new Error('Storage unavailable'));
    vi.stubGlobal('fetch', fetcher);
    expect(await downloadFile(document)).toBe(false);
    expect(fetcher).toHaveBeenCalledExactlyOnceWith(stored);
  });
  it('downloads a verified song directly from Cloudflare without visiting its provider', async () => {
    const stored = cloudflareSongUrl(song.audioUrl)!;
    state.verified.add(stored);
    const fetcher = vi.fn();
    expect(songDownloadUrl(song)).toBe(stored);
    expect(await resolveSongDownloadUrl(song, fetcher)).toBe(stored);
    expect(isDirectFileDownload(stored)).toBe(true);
    expect(fetcher).not.toHaveBeenCalled();
  });
  it('uses an unlisted song copy only after storage confirms it', async () => {
    const song = { id: '123-0', audioUrl: 'https://www.djerycom.ug/uploads/mp3/example.mp3' };
    const fetcher = vi.fn().mockResolvedValue(new Response(null, { status: 200 }));
    expect(await resolveSongDownloadUrl(song, fetcher)).toBe(cloudflareSongUrl(song.audioUrl));
    expect(fetcher).toHaveBeenCalledWith(cloudflareSongUrl(song.audioUrl), expect.objectContaining({ method: 'HEAD' }));
  });
  it('preserves the old download when a song has no stored copy', async () => {
    const song = { id: '123-0', audioUrl: 'https://www.djerycom.ug/uploads/mp3/example.mp3' };
    const fetcher = vi.fn().mockResolvedValue(new Response(null, { status: 404 }));
    expect(await resolveSongDownloadUrl(song, fetcher)).toBe('https://www.djerycom.ug/download?link=uploads%2Fmp3%2Fexample.mp3&id=123');
  });
  it('uses unlisted Howwe songs directly without a probe', async () => {
    const fetcher = vi.fn();
    expect(songDownloadUrl(song)).toBe(cloudflareSongUrl(song.audioUrl));
    expect(await resolveSongDownloadUrl(song, fetcher)).toBe(cloudflareSongUrl(song.audioUrl));
    expect(fetcher).not.toHaveBeenCalled();
  });
  it('keeps owned Radio repository downloads on GitHub unless individually verified', async () => {
    const song = { id: 'owned-0', audioUrl: 'https://raw.githubusercontent.com/Fresh-Teacher/Fresh-Teacher-s-Radio/main/song.mp3' };
    const fetcher = vi.fn().mockResolvedValue(new Response(null, { status: 404 }));
    expect(songDownloadUrl(song)).toBe(song.audioUrl);
    expect(await resolveSongDownloadUrl(song, fetcher)).toBe(song.audioUrl);
    state.verified.add(cloudflareSongUrl(song.audioUrl)!);
    expect(songDownloadUrl(song)).toBe(cloudflareSongUrl(song.audioUrl));
  });
  it('does not claim an unuploaded Maasokulutimbe download is available', async () => {
    const song = { id: '123-0', audioUrl: 'https://maasokulutimbe.b-cdn.net/song.mp3' };
    const fetcher = vi.fn().mockResolvedValue(new Response(null, { status: 404 }));
    expect(await resolveSongDownloadUrl(song, fetcher)).toBeUndefined();
    expect(fetcher).toHaveBeenCalledWith(cloudflareSongUrl(song.audioUrl), expect.objectContaining({ method: 'HEAD' }));
  });
  it('does not fetch the original of an unlisted complete-provider document on failure', async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(null, { status: 404 }));
    vi.stubGlobal('fetch', fetcher);
    expect(await downloadFile(document)).toBe(false);
    expect(fetcher).toHaveBeenCalledExactlyOnceWith(cloudflareDocumentUrl(document));
  });
  it('removes the external fallback only for individually verified photos', () => {
    const source = 'https://i.ytimg.com/vi/ulabwRwzA_8/mqdefault.jpg';
    const stored = 'https://pub-7b75faf17883423fb426cb533f205a42.r2.dev/lessons/thumbnails/ulabwRwzA_8.jpg';
    expect(withCloudflareImages([source])).toEqual([stored, source]);
    state.verified.add(stored);
    expect(withCloudflareImages([source])).toEqual([stored]);
  });
  it('recognizes remaining Bunny and owned GitHub audio without mapping live streams', () => {
    expect(cloudflareSongUrl('https://maasokulutimbe.b-cdn.net/song.mp3')).toMatch(/\/tracks\/[a-f0-9]{20}\.mp3$/);
    expect(cloudflareSongUrl('https://raw.githubusercontent.com/Fresh-Teacher/Fresh-Teacher-s-Radio/main/song.mp3')).toMatch(/\/tracks\/[a-f0-9]{20}\.mp3$/);
    expect(cloudflareSongUrl('https://stream.zeno.fm/ahtmyttw5mftv')).toBeNull();
  });
});