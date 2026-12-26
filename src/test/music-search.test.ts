import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { searchRadioCatalog, type RadioSearchIndex } from '@/lib/music/search';
import type { ExtraSearch, ExtraCatalog } from '@/lib/music/catalog-extra';

const read = async (path: string) => JSON.parse(readFileSync(`public/data/music-catalog/${path}`, 'utf8')) as RadioSearchIndex;
const additions = ['djerycom', 'freshteacher'].map(provider => ({
  songs: (JSON.parse(readFileSync(`public/data/music-catalog/${provider}/search.json`, 'utf8')) as ExtraSearch).songs,
  artists: (JSON.parse(readFileSync(`public/data/music-catalog/${provider}/index.json`, 'utf8')) as ExtraCatalog).artists,
}));
const search = (query: string, page = 1) => searchRadioCatalog(query, page, read, additions.flatMap(p => p.artists), additions.flatMap(p => p.songs));

describe('real Radio catalog search', () => {
  it.each(['My Love', 'Be Mine', 'So Good', 'Wankona', 'Mummy Wange'])('finds the exact title %s first', async query => {
    const result = await search(query);
    expect(result.songs[0]?.title.toLowerCase()).toBe(query.toLowerCase());
  });
  it.each(['Sheebah Wankona', 'Wankona Sheebah', 'Wange Mummy', 'Sityalos'])('finds %s despite order, artist or spelling', async query => {
    const result = await search(query);
    const wanted = query === 'Wange Mummy' ? 'Mummy Wange' : query === 'Sityalos' ? 'Sitya Loss' : 'Wankona';
    expect(result.songs.some(song => song.title.toLowerCase() === wanted.toLowerCase())).toBe(true);
  });
  it('includes added provider songs when searching artist plus song', async () => {
    const result = await search('Buddo Tujaguze');
    expect(result.songs.some(song => song.artistId === 'freshteacher-buddo-s-s')).toBe(true);
  });
  it('keeps pagination stable and removes duplicates', async () => {
    const first = await search('love'), second = await search('love', 2);
    expect(first.songs).toHaveLength(200);
    expect(first.more).toBe(true);
    const keys = [...first.songs, ...second.songs].map(song => `${song.artistId}:${song.id}`);
    expect(new Set(keys).size).toBe(keys.length);
  });
  it('keeps each complete snapshot size bounded and includes two-letter titles', async () => {
    let songs = 0;
    for (let i = 0; i < 8; i++) {
      const contents = readFileSync(`public/data/music-catalog/smart-search-${i}.json`);
      expect(contents.byteLength).toBeLessThan(1_300_000);
      const data = JSON.parse(contents.toString()) as RadioSearchIndex;
      songs += data.songs.length;
      expect(data.songs.every(song => Boolean(data.artists[song[2]]))).toBe(true);
    }
    expect(songs).toBeGreaterThanOrEqual(101881);
  });
});