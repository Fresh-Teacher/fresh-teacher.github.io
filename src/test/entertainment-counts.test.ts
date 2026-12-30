import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import counts from '@/data/entertainment-counts.json';
import { getVjCatalog, getNonTranslatedCatalog } from '@/lib/freshflix/luganda-movies';
import { liveTvCountryCounts } from '@/lib/freshflix/live-tv';
import radioMetadata from '@/lib/music/radio-catalog-metadata.json';

const read = (path: string) => JSON.parse(readFileSync(path, 'utf8'));

describe('Entertainment catalog counts stay in sync with their sections', () => {
  it('counts translated and original-language movies, not series', () => {
    expect(counts.flix).toBe(getVjCatalog('all', 0, 1).total + getNonTranslatedCatalog(null, 0, 1).total);
  });
  it('counts the full radio directory', () => {
    expect(counts.radio).toBe(radioMetadata.totalStations);
  });
  it('includes worldwide TV and the additional presets', () => {
    expect(counts.tv).toBe([...liveTvCountryCounts.values()].reduce((sum, count) => sum + count, 0));
  });
  it('includes songs from all three music providers', () => {
    const total = ['browse.json', 'djerycom/index.json', 'freshteacher/index.json']
      .reduce((sum, path) => sum + read(`public/data/music-catalog/${path}`).totalTracks, 0);
    expect(counts.music).toBe(total);
  });
  it('counts the complete games catalog, not just its first page', () => {
    expect(counts.games).toBe(read('public/fresh-games/data/catalog/manifest.json').total);
  });
  it('counts educational videos once each', () => {
    expect(counts.tube).toBe(read('src/data/freshflix/educational-videos.json').length);
  });
});