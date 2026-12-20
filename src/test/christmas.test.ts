import { describe, expect, it } from 'vitest';
import { isChristmasSeason } from '@/lib/christmas';

describe('Christmas celebration dates', () => {
  it('includes December 18 through New Year and January 5', () => {
    for (const date of [new Date(2026, 11, 18), new Date(2026, 11, 25), new Date(2026, 11, 31), new Date(2027, 0, 1), new Date(2027, 0, 5)]) {
      expect(isChristmasSeason(date)).toBe(true);
    }
  });
  it('does not decorate outside the holiday window', () => {
    for (const date of [new Date(2026, 11, 17), new Date(2027, 0, 6), new Date(2026, 5, 25)]) {
      expect(isChristmasSeason(date)).toBe(false);
    }
  });
});