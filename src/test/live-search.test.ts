import { describe, expect, it } from 'vitest';
import { rankByName } from '@/lib/live/rank';
import { searchStations } from '@/lib/music/live-stations';
import { searchLiveTvChannels } from '@/lib/freshflix/live-tv';

describe('live search', () => {
  it('puts names that start with the query first', () => {
    expect(rankByName(['Big Galaxy', 'Galaxy FM', 'galaxy'], 'galaxy', x => x)).toEqual(['galaxy', 'Galaxy FM', 'Big Galaxy']);
  });
  it('finds a radio station by name', () => {
    expect(searchStations('galaxy')[0]?.id).toBe('galaxy-fm');
  });
  it('finds a TV channel by name', () => {
    expect(searchLiveTvChannels('bukedde')[0]?.name.toLowerCase()).toContain('bukedde');
  });
  it('needs at least 2 letters', () => {
    expect(searchStations('g')).toEqual([]);
    expect(searchLiveTvChannels('b')).toEqual([]);
  });
});
