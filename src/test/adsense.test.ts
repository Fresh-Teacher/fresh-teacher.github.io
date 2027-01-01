import { describe, expect, it } from 'vitest';
import { ADSENSE_HOSTS, adsenseBootstrap, adsenseEnabled, isAdPage, shouldLoadAdsense } from '../lib/adsense';

describe('production ads', () => {
  it('loads ads on the production site without any cookie choice', () => {
    expect(shouldLoadAdsense(true, 'fresh-teacher.github.io')).toBe(true);
  });
  it('loads ads on the custom domains and their www forms', () => {
    expect(shouldLoadAdsense(true, 'freshteachers.technology')).toBe(true);
    expect(shouldLoadAdsense(true, 'www.freshteachers.technology')).toBe(true);
    expect(shouldLoadAdsense(true, 'freshteachers.tech')).toBe(true);
    expect(shouldLoadAdsense(true, 'www.freshteachers.tech')).toBe(true);
  });
  it('does not request ads on previews', () => {
    expect(shouldLoadAdsense(true, 'localhost')).toBe(false);
    expect(shouldLoadAdsense(true, '127.0.0.1')).toBe(false);
    expect(shouldLoadAdsense(true, 'id-preview--6bdc6ddb-8108-44ae-884b-1df3b78a33d4.lovable.app')).toBe(false);
    expect(shouldLoadAdsense(true, 'fresh-teacher.github.io.example.com')).toBe(false);
    expect(shouldLoadAdsense(true, 'freshteachers.technology.example.com')).toBe(false);
    expect(shouldLoadAdsense(true, 'freshteachers.tech.example.com')).toBe(false);
    expect(shouldLoadAdsense(false, 'fresh-teacher.github.io')).toBe(false);
    expect(shouldLoadAdsense(false, 'freshteachers.technology')).toBe(false);
    expect(shouldLoadAdsense(false, 'freshteachers.tech')).toBe(false);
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
  it.each(['freshteachers.technology', 'freshteachers.tech'])('injects the publisher tag on %s', hostname => {
    document.getElementById('ft-adsense')?.remove();
    new Function('window', 'document', adsenseBootstrap)(
      { location: { hostname, pathname: '/freshflix' } },
      document,
    );
    expect(document.getElementById('ft-adsense')?.getAttribute('src')).toBe(
      'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-8782637659456848',
    );
    document.getElementById('ft-adsense')?.remove();
  });
  it('keeps every section on the same allowlist', () => {
    expect(ADSENSE_HOSTS).toEqual(['fresh-teacher.github.io', 'freshflix.live', 'www.freshflix.live', 'freshteachers.technology', 'www.freshteachers.technology', 'freshteachers.tech', 'www.freshteachers.tech']);
  });
});
