import { describe, expect, it } from 'vitest';
import { filterLiveTvChannels, liveTvCategories, liveTvShelfGroups } from '@/lib/freshflix/live-tv';
import { filterStations, stationShelfGroups } from '@/lib/music/live-stations';
import { continentOf } from '@/lib/live/continents';

describe('live TV and radio groupings', () => {
  it('finds Al Jazeera when browsing Asia', () => {
    expect(filterLiveTvChannels('al jazeera', '', '', 'all', 'Asia').length).toBeGreaterThan(0);
    expect(filterLiveTvChannels('al jazeera', '', '', 'all', 'Africa')).toHaveLength(0);
  });
  it('keeps adult channels out of shelves and the category list', () => {
    const { genres, continents } = liveTvShelfGroups();
    expect([...genres, ...continents].flatMap(g => g.channels).some(c => c.categories.includes('XXX'))).toBe(false);
    expect(liveTvCategories).not.toContain('XXX');
  });
  it('offers news, kids, music, documentary shelves and continent shelves', () => {
    const titles = liveTvShelfGroups().genres.map(g => g.title);
    expect(titles).toEqual(expect.arrayContaining(['News channels', 'Cartoons & kids', 'Music TV', 'Documentaries']));
    expect(liveTvShelfGroups().continents.map(g => g.search.continent)).toContain('Africa');
  });
  it('filters radio by continent', () => {
    expect(filterStations('', '', '', '', 'Africa').every(s => continentOf(s.station?.countryCode) === 'Africa')).toBe(true);
    expect(stationShelfGroups().genres.length).toBeGreaterThan(0);
  });
});
