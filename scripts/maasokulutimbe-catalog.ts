import { normalizeMovieTitle } from '../src/lib/freshflix/luganda-shared';
import type { LugandaMovie } from '../src/lib/freshflix/luganda-movies';

export type SuppliedMovie = {
  title: string; year?: number | null; vj?: string | null; translation?: string;
  href?: string | null; verifiedHref?: string | null; videoLinks?: (string | { url: string })[]; embedLinks?: string[];
  thumbnail?: string | null; genres?: string[]; overview?: string | null;
};
export type SourceCheck = { url: string; reachable: boolean };
export type FormatCheck = { url: string; plays: boolean; error?: string; code?: number };
const genreIds: Record<string, number> = {
  action: 28, adventure: 12, animation: 16, comedy: 35, crime: 80, documentary: 99,
  drama: 18, family: 10751, fantasy: 14, history: 36, horror: 27, music: 10402,
  mystery: 9648, romance: 10749, 'love story': 10749, 'science fiction': 878,
  'sci fi': 878, thriller: 53, war: 10752, western: 37,
};
export function cleanImportedTitle(title: string) {
  return title.replace(/\s+(?:HD\s+)?full\s+(?:(?:non[ -]?translated|translated|English|Luganda)\s+)?movies?\b.*$/i, '')
    .replace(/\b(?:full\s+)?(?:non[ -]?translated|translated)\s+movies?\b/ig, '')
    .replace(/\s+full\s+movie\s*$/i, '').replace(/\s+/g, ' ').trim();
}
export function suppliedMovieSources(movie: SuppliedMovie): string[] {
  const urls: string[] = [];
  for (const value of [movie.href, movie.verifiedHref, ...(movie.videoLinks ?? []).map(link => typeof link === 'string' ? link : link.url), ...(movie.embedLinks ?? [])]) {
    if (!value) continue;
    try {
      const url = new URL(value);
      if (url.protocol !== 'https:') continue;
      if (url.hostname === 'usc1.contabostorage.com') urls.push(url.href);
      else if (['www.youtube.com', 'youtube.com', 'youtu.be'].includes(url.hostname)) {
        const id = url.hostname === 'youtu.be' ? url.pathname.slice(1)
          : url.pathname === '/watch' ? url.searchParams.get('v') : url.pathname.match(/^\/embed\/([\w-]{11})/)?.[1];
        if (id && /^[\w-]{11}$/.test(id)) urls.push(`https://www.youtube.com/watch?v=${id}`);
      }
    } catch { /* Malformed or unresolved addresses are not playable releases. */ }
  }
  return [...new Set(urls)];
}
export function buildImportedCatalog(input: SuppliedMovie[], existing: { translated: LugandaMovie[]; original: LugandaMovie[] }, checks: SourceCheck[], formats: FormatCheck[], options: { skipChecks?: boolean } = {}) {
  // URL spelling in the source may contain spaces; compare canonical addresses.
  const canonical = (url: string) => new URL(url).href;
  const reachable = new Set(checks.filter(check => check.reachable).map(check => canonical(check.url)));
  const decodeFailures = new Set(formats.filter(check => !check.plays && (check.code === 3 || check.code === 4)).map(check => canonical(check.url)));
  const seen = new Set([...existing.translated, ...existing.original].map(movie => canonical(movie.href)));
  const translated: LugandaMovie[] = [], original: LugandaMovie[] = [];
  let rejectedSources = 0, duplicateSources = 0;
  for (const movie of input) {
    const sources = suppliedMovieSources(movie);
    // Some supplied posts have only a promotional title; retain their filename identity.
    const clean = cleanImportedTitle(movie.title) || (sources[0] ? decodeURIComponent(new URL(sources[0]).pathname.split('/').pop() ?? '').replace(/\.[^.]+$/, '').replace(/_/g, ' ').trim() : '');
    if (!clean) continue;
    // Ambiguous source posts with a named VJ are translations; without a VJ do not invent one.
    const isTranslated = movie.translation === 'translated' || Boolean(movie.vj);
    const base = isTranslated ? existing.translated : existing.original;
    const matching = base.filter(entry => normalizeMovieTitle(entry.title) === normalizeMovieTitle(clean));
    const years = new Set(matching.map(entry => entry.year));
    const year = movie.year && movie.year > 0 ? movie.year : years.size === 1 ? matching[0]?.year ?? 0 : 0;
    const identity = matching.find(entry => entry.year === year);
    for (const href of sources) {
      if (!options.skipChecks && (!reachable.has(href) || decodeFailures.has(href))) { rejectedSources++; continue; }
      if (seen.has(href)) { duplicateSources++; continue; }
      seen.add(href);
      const genres = movie.genres ?? [];
      const overview = movie.overview?.trim().replace(/^(?:download|watch online)\b\s*/i, '') || identity?.overview;
      const entry: LugandaMovie = {
        title: identity?.title ?? clean, year, vj: isTranslated ? movie.vj?.trim().replace(/[\s–—-]+$/u, '') || 'Luganda Translated' : '', href,
        ...(movie.thumbnail ? { thumbnail: movie.thumbnail } : identity?.thumbnail ? { thumbnail: identity.thumbnail } : {}),
        ...(overview ? { overview } : {}),
        genres, genreIds: [...new Set(genres.flatMap(genre => {
          const id = genreIds[genre.toLowerCase().trim()]; return id ? [id] : [];
        }))],
      };
      (isTranslated ? translated : original).push(entry);
    }
  }
  return { translated, original, rejectedSources, duplicateSources };
}
