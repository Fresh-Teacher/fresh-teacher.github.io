import { CLOUDFLARE_MUSIC_BASE } from '@/lib/cloudflare-media';
import { z } from 'zod';

const storedKey = z.string().regex(/^[a-f0-9]{20}\.(?:mp3|wav|m4a|aac|ogg)$/);

export function storedSongDownloadUrl(url: string, filename: string) {
  // Static exports have no server endpoints; preserve their original direct link.
  if (import.meta.env['VITE_GITHUB_PAGES'] === 'true' || String(import.meta.env['VITE_PUBLIC_SITE_URL'] ?? '').includes('github.io')) return url;
  const address = new URL(url);
  const key = address.pathname.slice('/tracks/'.length);
  if (address.origin !== CLOUDFLARE_MUSIC_BASE || !address.pathname.startsWith('/tracks/') || !storedKey.safeParse(key).success) return url;
  return `/api/public/song-file/${encodeURIComponent(filename)}?key=${encodeURIComponent(key)}`;
}

export async function serveSongFile({ request }: { request: Request }) {
  const address = new URL(request.url);
  const key = storedKey.safeParse(address.searchParams.get('key'));
  if (!key.success) return new Response('Song not allowed', { status: 400 });
  try {
    const upstream = await fetch(`${CLOUDFLARE_MUSIC_BASE}/tracks/${key.data}`, {
      method: request.method === 'HEAD' ? 'HEAD' : 'GET', redirect: 'error', signal: AbortSignal.timeout(20000),
    });
    if (!upstream.ok) { await upstream.body?.cancel(); return new Response('Song unavailable', { status: 502 }); }
    const type = upstream.headers.get('content-type') ?? '';
    if (!/^(?:audio\/|application\/octet-stream)/i.test(type)) {
      await upstream.body?.cancel(); return new Response('Song unavailable', { status: 502 });
    }
    const name = decodeURIComponent(address.pathname.split('/').pop() ?? 'song.mp3').replace(/[\\/\x00-\x1f]/g, '_');
    const headers = new Headers({
      'Content-Type': type,
      'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(name).replace(/['()*]/g, c => `%${c.charCodeAt(0).toString(16)}`)}`,
      'X-Content-Type-Options': 'nosniff',
    });
    return new Response(upstream.body, { headers });
  } catch { return new Response('Song unavailable', { status: 502 }); }
}