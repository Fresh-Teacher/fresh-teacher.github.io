import { afterEach, expect, it, vi } from 'vitest';
import { serveSongFile } from '@/lib/music/song-file';

afterEach(() => vi.unstubAllGlobals());
it('streams a public stored song as a named attachment without buffering it', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('audio', { headers: { 'Content-Type': 'audio/mpeg' } })));
  const response = await serveSongFile({ request: new Request('https://example.com/api/public/song-file/My%20song.mp3?key=c7c9a2523d16484972b8.mp3') });
  expect(response.headers.get('Content-Disposition')).toBe("attachment; filename*=UTF-8''My%20song.mp3");
  expect(await response.text()).toBe('audio');
  expect(fetch).toHaveBeenCalledWith('https://pub-c4490965054a47848aebc93781fbb89f.r2.dev/tracks/c7c9a2523d16484972b8.mp3', expect.objectContaining({ redirect: 'error' }));
});
it('rejects arbitrary sources and path traversal before fetching', async () => {
  vi.stubGlobal('fetch', vi.fn());
  const response = await serveSongFile({ request: new Request('https://example.com/api/public/song-file/song.mp3?key=../../private') });
  expect(response.status).toBe(400);
  expect(fetch).not.toHaveBeenCalled();
});
it('rejects a web page returned instead of audio', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('<html>', { headers: { 'Content-Type': 'text/html' } })));
  const response = await serveSongFile({ request: new Request('https://example.com/api/public/song-file/song.mp3?key=c7c9a2523d16484972b8.mp3') });
  expect(response.status).toBe(502);
});