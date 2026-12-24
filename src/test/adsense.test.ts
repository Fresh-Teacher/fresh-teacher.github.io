import { describe, expect, it } from 'vitest';
import { adsenseBootstrap, adsenseEnabled, isAdPage, shouldLoadAdsense } from '../lib/adsense';

describe('production ads', () => {
  it('loads ads on the production site without any cookie choice', () => {
    expect(shouldLoadAdsense(true, 'fresh-teacher.github.io')).toBe(true);
  });
  it('does not request ads on previews', () => {
    expect(shouldLoadAdsense(true, 'localhost')).toBe(false);
    expect(shouldLoadAdsense(true, '127.0.0.1')).toBe(false);
    expect(shouldLoadAdsense(true, 'id-preview--6bdc6ddb-8108-44ae-884b-1df3b78a33d4.lovable.app')).toBe(false);
    expect(shouldLoadAdsense(true, 'fresh-teacher.github.io.example.com')).toBe(false);
    expect(shouldLoadAdsense(false, 'fresh-teacher.github.io')).toBe(false);
  });
});

describe('ad pages', () => {
  it.each(['/', '/p7.html', '/primary/p7', '/search', '/doc/p7-maths-2024', '/radio', '/radio/live', '/radio/song/live-radio/cbs-emmanduso', '/freshflix', '/freshflix/live', '/freshflix/series/example', '/freshflix/lesson/example', '/games', '/games/game/tetris'])('allows content ads on %s', path => {
    expect(isAdPage(path)).toBe(true);
  });
  it.each(['/privacy', '/radio/terms', '/freshflix/dmca', '/games/about', '/api/public/test-document', '/sitemap.xml'])('excludes utility or legal page %s', path => {
    expect(isAdPage(path)).toBe(false);
  });
  it('defaults production ads on without a required build flag', () => {
    expect(adsenseEnabled).toBe(true);
  });
  it('uses one script for a production catalog page', () => {
    document.getElementById('ft-adsense')?.remove();
    const run = new Function('window', 'document', adsenseBootstrap);
    run({ location: { hostname: 'fresh-teacher.github.io', pathname: '/p7.html' } }, document);
    run({ location: { hostname: 'fresh-teacher.github.io', pathname: '/radio' } }, document);
    expect(document.querySelectorAll('#ft-adsense')).toHaveLength(1);
    document.getElementById('ft-adsense')?.remove();
  });
});
