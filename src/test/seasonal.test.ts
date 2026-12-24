import { describe, expect, it } from 'vitest';
import { getCelebration } from '@/lib/seasonal';

const localDate = (year: number, month: number, day: number) => new Date(year, month - 1, day, 12);

describe('Seasonal celebration selection', () => {
  it('celebrates the three calendar days of Eid al-Fitr', () => {
    for (const day of [20, 21, 22]) expect(getCelebration(localDate(2026, 3, day))).toBe('eid-al-fitr');
    expect(getCelebration(localDate(2026, 3, 19))).toBeNull();
    expect(getCelebration(localDate(2026, 3, 23))).toBeNull();
  });
  it('celebrates the three calendar days of Eid al-Adha', () => {
    for (const day of [27, 28, 29]) expect(getCelebration(localDate(2026, 5, day))).toBe('eid-al-adha');
    expect(getCelebration(localDate(2026, 5, 26))).toBeNull();
    expect(getCelebration(localDate(2026, 5, 30))).toBeNull();
  });
  it('follows the lunar calendar in later years rather than fixed Gregorian dates', () => {
    expect(getCelebration(localDate(2027, 3, 9))).toBe('eid-al-fitr');
    expect(getCelebration(localDate(2027, 3, 20))).toBeNull();
  });
  it('preserves Christmas and leaves ordinary days undecorated', () => {
    expect(getCelebration(localDate(2026, 12, 18))).toBe('christmas');
    expect(getCelebration(localDate(2027, 1, 5))).toBe('christmas');
    expect(getCelebration(localDate(2027, 1, 6))).toBeNull();
    expect(getCelebration(new Date(NaN))).toBeNull();
  });
});