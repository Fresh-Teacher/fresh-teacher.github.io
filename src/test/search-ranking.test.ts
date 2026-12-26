import { describe, expect, it } from 'vitest';
import { createSearchRanker } from '@/lib/search-ranking';

describe('cross-section matching', () => {
  it.each([
    ['My Love', 'My Love', ''], ['Be Mine', 'Be Mine', ''], ['In My', 'In My', ''],
    ['Wange Mummy', 'Mummy Wange', 'Sheebah Karungi'],
    ['Wankona Sheebah', 'Wankona', 'Sheebah Karungi'],
    ['Eddy Kenzo Sitya Loss', 'Sitya Loss', 'Eddy Kenzo'],
    ['Sityalos', 'Sitya Loss', 'Eddy Kenzo'],
    ['spider man', 'Spider-Man', 'Action'], ['spidr man', 'Spider-Man', 'Action'],
    ['aveng', 'Avengers: Endgame', '2019'],
    ['jigswa', 'Jigsaw', 'Puzzle'],
  ])('matches %s to %s', (query, title, context) => {
    expect(createSearchRanker(query)(title, context)).not.toBeNull();
  });
  it('puts exact titles before prefixes, artist-only matches and typos', () => {
    const rank = createSearchRanker('Wankona');
    expect(rank('Wankona')).toBeLessThan(rank('Wankona Remix')!);
    expect(rank('Wankona Remix')).toBeLessThan(rank('Other Song', 'Wankona Band')!);
    expect(rank('Wankona')).toBeLessThan(rank('Wankna')!);
  });
  it('requires every query word and avoids fuzzy short words and years', () => {
    expect(createSearchRanker('Wankona Beyoncé')('Wankona', 'Sheebah')).toBeNull();
    expect(createSearchRanker('my love')('By Love')).toBeNull();
    expect(createSearchRanker('2026')('Movie', '2025')).toBeNull();
  });
});