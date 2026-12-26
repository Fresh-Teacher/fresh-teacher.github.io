import { describe, expect, it } from 'vitest';
import { searchGameIndex } from '@/lib/games/catalog-search';
import type { SearchIndex } from '@/lib/games/catalog-shared';

const index: SearchIndex = { categories: ['Action', 'Puzzle'], games: [
  ['Spider-Man', 0, ''], ['Spider-Man Jigsaw', 1, ''], ['Super Spider Man', 0, ''],
] };
describe('Games ranked search', () => {
  it.each(['spider man', 'spidr man', 'man spider'])('handles punctuation, typos and order: %s', query => {
    expect(searchGameIndex(index, query).items[0]?.title).toBe('Spider-Man');
  });
  it('retains category context', () => {
    const result = searchGameIndex(index, 'spider man', 60, 'Puzzle');
    expect(result.total).toBe(1);
    expect(result.items[0]?.category).toBe('Puzzle');
  });
  it('reports total matches and lets people reveal more than 60', () => {
    const many: SearchIndex = { categories: ['Action'], games: Array.from({ length: 75 }, (_, i) => [`Spider Man ${i}`, 0, '']) };
    expect(searchGameIndex(many, 'spider man').total).toBe(75);
    expect(searchGameIndex(many, 'spider man').items).toHaveLength(60);
    expect(searchGameIndex(many, 'spider man', 120).items).toHaveLength(75);
  });
  it('does not match an unrelated extra query word', () => {
    expect(searchGameIndex(index, 'spider football').total).toBe(0);
  });
  it('handles neighboring-letter swaps without losing category context', () => {
    const puzzles: SearchIndex = { categories: ['Puzzle'], games: [['Jigsaw Puzzle', 0, '']] };
    expect(searchGameIndex(puzzles, 'jigswa', 60, 'Puzzle').items[0]?.title).toBe('Jigsaw Puzzle');
  });
});