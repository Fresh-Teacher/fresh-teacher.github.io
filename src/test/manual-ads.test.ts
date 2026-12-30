import { describe, expect, it } from 'vitest';
import { requestAdOnce, shouldRequestManualAd, showCatalogAd } from '@/lib/manual-ads';
import units from '@/data/ad-units.json';
import tracking from '@/data/site-tracking.json';

describe('manual ad safeguards', () => {
  it('uses the supplied Catalog Feed unit', () => {
    expect(units.catalog).toBe('6708057658');
  });
  it('uses the supplied Document Detail unit', () => {
    expect(units.document).toBe('7993219163');
  });
  it('uses the supplied publisher for units and the shared script', () => {
    expect(tracking.adsensePublisher).toBe('ca-pub-8782637659456848');
    expect(new URL(tracking.adsenseScript).searchParams.get('client')).toBe('ca-pub-8782637659456848');
  });
  it('repeats catalog ads every six documents, only when more follow', () => {
    expect(Array.from({ length: 12 }, (_, i) => i).filter(i => showCatalogAd(i, 12))).toEqual([5]);
    expect(Array.from({ length: 50 }, (_, i) => i).filter(i => showCatalogAd(i, 50))).toEqual([5, 11, 17, 23, 29, 35, 41, 47]);
    expect(showCatalogAd(7, 8)).toBe(false);
    expect(showCatalogAd(15, 16)).toBe(false);
    expect(showCatalogAd(0, 0)).toBe(false);
    expect(showCatalogAd(-1, 12)).toBe(false);
    expect(showCatalogAd(7.5, 12)).toBe(false);
  });
  it.each([1, 2, 3, 4, 5, 6])('gives a short list of %i items exactly one trailing ad', count => {
    expect(Array.from({ length: count }, (_, i) => i).filter(i => showCatalogAd(i, count))).toEqual([count - 1]);
  });
  it('avoids duplicate trailing ads and invalid list positions', () => {
    expect(Array.from({ length: 7 }, (_, i) => i).filter(i => showCatalogAd(i, 7))).toEqual([5]);
    expect(showCatalogAd(6, 6)).toBe(false);
    expect(showCatalogAd(0, 1.5)).toBe(false);
  });
  it('never requests manual ads on previews or disabled builds', () => {
    expect(shouldRequestManualAd(true, 'localhost', '1234567890')).toBe(false);
    expect(shouldRequestManualAd(false, 'fresh-teacher.github.io', '1234567890')).toBe(false);
  });
  it('requests manual ads on production without a cookie choice', () => {
    expect(shouldRequestManualAd(true, 'fresh-teacher.github.io', '1234567890')).toBe(true);
  });
  it.each(['/p7.html', '/search', '/radio/live', '/freshflix/lesson/example', '/games/game/tetris'])('requests production content ads on %s', path => {
    expect(shouldRequestManualAd(true, 'fresh-teacher.github.io', units.catalog, path)).toBe(true);
  });
  it('does not send requests for missing or invalid unit IDs', () => {
    for (const slot of [null, '', 'placeholder', '123x']) {
      expect(shouldRequestManualAd(true, 'fresh-teacher.github.io', slot)).toBe(false);
    }
  });
  it('queues each physical element only once, including after failure', () => {
    const node = document.createElement('ins');
    let calls = 0;
    const push = () => { calls++; };
    expect(requestAdOnce(node, push)).toBe(true);
    expect(requestAdOnce(node, push)).toBe(false);
    expect(calls).toBe(1);
    const failed = document.createElement('ins');
    requestAdOnce(failed, () => { throw new Error('Network unavailable'); });
    expect(requestAdOnce(failed, push)).toBe(false);
    expect(calls).toBe(1);
  });
});