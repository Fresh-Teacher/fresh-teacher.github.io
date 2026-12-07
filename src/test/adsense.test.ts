import { describe, expect, it, vi } from 'vitest';
import { ADSENSE_HOSTS, adsenseBootstrap, isAdPage, isAdsenseHost } from '../lib/adsense';
import tracking from '@/data/site-tracking.json';

describe('production ads', () => {
  it('loads ads on every allowed production host without any cookie choice', () => {
    expect(isAdsenseHost('fresh-teacher.github.io')).toBe(true);
    expect(isAdsenseHost('freshflix.live')).toBe(true);
    expect(isAdsenseHost('www.freshflix.live')).toBe(true);
    expect(ADSENSE_HOSTS).toEqual(['fresh-teacher.github.io', 'freshflix.live', 'www.freshflix.live']);
  });
  it('does not request ads on previews', () => {
    expect(isAdsenseHost('localhost')).toBe(false);
    expect(isAdsenseHost('127.0.0.1')).toBe(false);
    expect(isAdsenseHost('id-preview--6bdc6ddb-8108-44ae-884b-1df3b78a33d4.lovable.app')).toBe(false);
    expect(isAdsenseHost('fresh-teacher.github.io.example.com')).toBe(false);
    expect(isAdsenseHost('')).toBe(false);
  });
});

// The bootstrap is the inline head script, so it is exercised with a stand-in document and location.
function runBootstrap(hostname: string, pathname = '/') {
  const appendChild = vi.fn();
  const script: Record<string, unknown> = {};
  const doc = {
    getElementById: () => null,
    createElement: () => script,
    head: { appendChild },
  };
  new Function('document', 'location', adsenseBootstrap)(doc, { hostname, pathname });
  return { appendChild, script };
}

describe('site tag bootstrap', () => {
  it('adds the publisher tag on every page of a production host', () => {
    for (const pathname of ['/', '/p7', '/doc/p7-maths-2024', '/more/packages', '/about', '/freshflix']) {
      const { appendChild, script } = runBootstrap('fresh-teacher.github.io', pathname);
      expect(appendChild, `pathname ${pathname}`).toHaveBeenCalledOnce();
      expect(script).toMatchObject({
        id: 'ft-adsense',
        async: true,
        crossOrigin: 'anonymous',
        src: tracking.adsenseScript,
      });
    }
  });
  it('adds the tag on the Entertainment domains too', () => {
    for (const hostname of ['freshflix.live', 'www.freshflix.live']) {
      const { appendChild } = runBootstrap(hostname, '/freshflix');
      expect(appendChild, hostname).toHaveBeenCalledOnce();
    }
  });
  it('stays dormant on previews, even on a document page', () => {
    for (const hostname of ['localhost', '127.0.0.1', 'id-preview--6bdc6ddb-8108-44ae-884b-1df3b78a33d4.lovable.app']) {
      const { appendChild } = runBootstrap(hostname, '/doc/p7-maths-2024');
      expect(appendChild, hostname).not.toHaveBeenCalled();
    }
  });
  it('never adds the tag twice when it is already in the head', () => {
    const appendChild = vi.fn();
    const doc = {
      getElementById: (id: string) => (id === 'ft-adsense' ? {} : null),
      createElement: () => ({}),
      head: { appendChild },
    };
    new Function('document', 'location', adsenseBootstrap)(doc, { hostname: 'fresh-teacher.github.io', pathname: '/' });
    expect(appendChild).not.toHaveBeenCalled();
  });
});

describe('ad pages', () => {
  it('allows manual ad units only on document pages', () => {
    expect(isAdPage('/doc/p7-maths-2024')).toBe(true);
    expect(isAdPage('/')).toBe(false);
    expect(isAdPage('/p7.html')).toBe(false);
    expect(isAdPage('/primary/p7')).toBe(false);
    expect(isAdPage('/search')).toBe(false);
  });
});
