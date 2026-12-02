import { afterEach, describe, expect, it, vi } from 'vitest';
import { TtlCache } from '@/lib/freshflix/ttl-cache';

afterEach(() => vi.useRealTimers());
describe('Settled-value cache', () => {
  it('expires movie data after ten minutes', () => {
    vi.useFakeTimers();
    const cache = new TtlCache<number>(600_000, 2);
    cache.set('movie', 42);
    vi.advanceTimersByTime(599_999);
    expect(cache.get('movie')).toBe(42);
    vi.advanceTimersByTime(1);
    expect(cache.get('movie')).toBeUndefined();
  });
  it('bounds memory and supports cached misses', () => {
    const cache = new TtlCache<number | null>(600_000, 2);
    cache.set('a', 1);
    cache.set('b', null);
    cache.set('c', 3);
    expect(cache.get('a')).toBeUndefined();
    expect(cache.get('b')).toBeNull();
    expect(cache.get('c')).toBe(3);
  });
});