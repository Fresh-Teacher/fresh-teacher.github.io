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
  it('repeats catalog ads every eight documents, only when more follow', () => {
    expect(Array.from({ length: 12 }, (_, i) => i).filter(i => showCatalogAd(i, 12))).toEqual([7]);
    expect(Array.from({ length: 50 }, (_, i) => i).filter(i => showCatalogAd(i, 50))).toEqual([7, 15, 23, 31, 39, 47]);
    expect(showCatalogAd(7, 8)).toBe(false);
    expect(showCatalogAd(15, 16)).toBe(false);
    expect(showCatalogAd(0, 0)).toBe(false);
    expect(showCatalogAd(-1, 12)).toBe(false);
    expect(showCatalogAd(7.5, 12)).toBe(false);
  });
  it('never requests manual ads on previews or disabled builds', () => {
    expect(shouldRequestManualAd(true, 'localhost', '1234567890')).toBe(false);
    expect(shouldRequestManualAd(false, 'fresh-teacher.github.io', '1234567890')).toBe(false);
  });
  it('requests manual ads on production without a cookie choice', () => {
    expect(shouldRequestManualAd(true, 'fresh-teacher.github.io', '1234567890')).toBe(true);
  });
  it('does not send requests for missing or invalid unit IDs', () => {
    for (const slot of [null, '', 'placeholder', '123x']) {
      expect(shouldRequestManualAd(true, 'fresh-teacher.github.io', slot)).toBe(false);
    }
  });
  it('queues each physical element only once after a successful request', () => {
    const node = document.createElement('ins');
    let calls = 0;
    const push = () => { calls++; };
    expect(requestAdOnce(node, push)).toBe(true);
    expect(requestAdOnce(node, push)).toBe(false);
    expect(calls).toBe(1);
    const failed = document.createElement('ins');
    requestAdOnce(failed, () => { throw new Error('Network unavailable'); });
    expect(requestAdOnce(failed, push)).toBe(true);
    expect(requestAdOnce(failed, push)).toBe(false);
    expect(calls).toBe(2);
  });
  it('does not queue an element already processed by Google', () => {
    const node = document.createElement('ins');
    node.dataset['adsbygoogleStatus'] = 'done';
    let calls = 0;
    expect(requestAdOnce(node, () => { calls++; })).toBe(false);
    expect(calls).toBe(0);
  });
});