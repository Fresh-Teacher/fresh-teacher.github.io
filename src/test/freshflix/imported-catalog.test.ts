import { describe, expect, it } from 'vitest';
import imported from '@/data/freshflix/maasokulutimbe-movies.json';
import { findLugandaStreams, findNonTranslatedStreams, getNonTranslatedCatalog, getVjCatalog, localMovieId, listTranslatedMovies } from '@/lib/freshflix/luganda-movies';
import { getLocalDetail } from '@/lib/freshflix/movie-catalog';
import { searchLugandaCatalog, searchNonTranslatedCatalog } from '@/lib/freshflix/luganda-search';
import { movieSource } from '@/lib/freshflix/playback-source';
import summary from '@/data/freshflix/catalog-summary.json';
import counts from '@/data/entertainment-counts.json';

describe('Imported FreshFlix movies', () => {
  it('keeps only allowed hosts and unique movie file addresses', () => {
    const movies = [...imported.translated, ...imported.original];
    expect(movies).toHaveLength(1396);
    expect(movies.filter(movie => new URL(movie.href).hostname === 'usc1.contabostorage.com')).toHaveLength(1269);
    expect(movies.filter(movie => new URL(movie.href).hostname === 'www.youtube.com')).toHaveLength(127);
    expect(new Set(movies.map(movie => movie.href)).size).toBe(movies.length);
    expect(movies.every(movie => ['usc1.contabostorage.com', 'www.youtube.com'].includes(new URL(movie.href).hostname))).toBe(true);
  });
  it('makes every imported movie reachable through its existing detail and stream identity', () => {
    for (const movie of imported.translated) {
      expect(localMovieId(movie)).toBeLessThan(0);
      expect(findLugandaStreams(movie.title, movie.year || '').some(stream => stream.href === movie.href)).toBe(true);
    }
    for (const movie of imported.original) {
      expect(localMovieId(movie)).toBeLessThan(0);
      expect(findNonTranslatedStreams(movie.title, movie.year || '').some(stream => stream.href === movie.href)).toBe(true);
    }
  });
  it('finds new MKV and YouTube movies in search and exposes playable details', async () => {
    const mkv = imported.translated.find(movie => movie.title === 'Basic Instincts');
    const yt = imported.translated.find(movie => movie.title === 'The Abduction');
    if (!mkv || !yt) throw new Error('Missing verified samples');
    expect(searchLugandaCatalog('Basic Instincts', 50).some(match => match.movie.href === mkv.href)).toBe(true);
    expect(searchLugandaCatalog('The Abduction', 50).some(match => match.movie.href === yt.href)).toBe(true);
    for (const movie of [mkv, yt]) {
      const detail = await getLocalDetail({ data: { id: localMovieId(movie) } });
      expect(detail.streams?.some(stream => stream.href === movie.href)).toBe(true);
    }
    expect(movieSource(yt.href)).toBe(yt.href);
    expect(searchNonTranslatedCatalog('Greenlnd Migration')[0]?.title).toBe('Greenland 2: Migration');
  });
  it('keeps compact totals in step with unique browse cards, not alternate file counts', () => {
    expect(summary.translatedTotal).toBe(getVjCatalog('all', 0, 1).total);
    expect(counts.flix).toBe(getVjCatalog('all', 0, 1).total + getNonTranslatedCatalog(null, 0, 1).total);
    expect(listTranslatedMovies().length).toBeGreaterThan(summary.translatedTotal);
  });
});
