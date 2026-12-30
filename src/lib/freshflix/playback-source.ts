/** Full movies and trailers share the same provider selection. */
export function youtubeMovieUrl(src: string): string | null {
  try {
    const url = new URL(src);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    const host = url.hostname.toLowerCase();
    const id = host === "youtu.be" ? url.pathname.slice(1).split("/")[0]
      : ["youtube.com", "www.youtube.com", "m.youtube.com", "www.youtube-nocookie.com", "youtube-nocookie.com"].includes(host)
        ? url.pathname === "/watch" ? url.searchParams.get("v") : url.pathname.match(/^\/(?:embed|shorts)\/([\w-]+)/)?.[1]
        : null;
    return id && /^[\w-]{11}$/.test(id) ? `https://www.youtube.com/watch?v=${id}` : null;
  } catch { return null; }
}

export function movieFileExtension(src: string): string {
  try { return new URL(src).pathname.match(/\.(mp4|mkv|m4v|webm|mov|ogv|ogg)$/i)?.[1]?.toLowerCase() ?? "mp4"; }
  catch { return "mp4"; }
}

/** Prefer imported working hosts while preserving every existing alternate version. */
export function preferredMovieStreams<T extends { href: string }>(streams: readonly T[]): T[] {
  const priority = (href: string) => {
    try { if (new URL(href).hostname === "usc1.contabostorage.com") return 0; } catch { /* Older provider entry. */ }
    return youtubeMovieUrl(href) ? 1 : 2;
  };
  return [...streams].sort((a, b) => priority(a.href) - priority(b.href));
}

export function movieSource(src: string, youtube = false) {
  const youtubeUrl = youtubeMovieUrl(src);
  if (youtubeUrl || youtube) return youtubeUrl ?? src;
  if (/\.m3u8(?:[?#]|$)/i.test(src)) return { src, type: "application/x-mpegurl" as const };
  const extension = movieFileExtension(src);
  // Select Vidstack's native video provider. The browser sniffs MKV/MOV codecs;
  // this is not transcoding and unsupported codecs need a file-player fallback.
  return { src, type: extension === "webm" ? "video/webm" as const
    : extension === "ogg" || extension === "ogv" ? "video/ogg" as const : "video/mp4" as const };
}