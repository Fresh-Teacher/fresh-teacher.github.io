/** Recognise individual lessons, not arbitrary YouTube URLs or playlists. */
export function youtubeLesson(url: string) {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.port) return null;
    const id = parsed.hostname === 'youtu.be' ? parsed.pathname.slice(1) : ['youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(parsed.hostname) ? (parsed.pathname === '/watch' ? parsed.searchParams.get('v') : parsed.pathname.match(/^\/(?:embed|shorts)\/([^/]+)$/)?.[1]) : null;
    return id && /^[\w-]{11}$/.test(id) ? { embedUrl: `https://www.youtube-nocookie.com/embed/${id}`, watchUrl: `https://www.youtube.com/watch?v=${id}` } : null;
  } catch { return null; }
}