import { afterEach, describe, expect, it, vi } from 'vitest';
import { adsenseEnabled, ensureAdsenseScript, shouldLoadAdsense } from '../lib/adsense';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  document.getElementById('ft-adsense')?.remove();
  document.getElementById('freshflix-adsense')?.remove();
});

describe('production ads', () => {
  it('enables static exports without a local environment file while preserving the kill switch', () => {
    expect(adsenseEnabled(undefined)).toBe(true);
    expect(adsenseEnabled('true')).toBe(true);
    expect(adsenseEnabled('false')).toBe(false);
  });
  it('guards the script loader itself against preview impressions', () => {
    vi.stubGlobal('location', { hostname: 'localhost', pathname: '/' });
    expect(ensureAdsenseScript()).toBeNull();
    expect(document.getElementById('ft-adsense')).toBeNull();
  });
  it('reuses the FreshFlix publisher script when navigating into the Library', () => {
    vi.stubGlobal('location', { hostname: 'fresh-teacher.github.io', pathname: '/' });
    vi.stubEnv('VITE_ENABLE_ADSENSE', 'true');
    const existing = document.createElement('script');
    existing.id = 'freshflix-adsense';
    document.head.appendChild(existing);
    expect(ensureAdsenseScript()).toBe(existing);
    expect(document.querySelectorAll('#ft-adsense, #freshflix-adsense')).toHaveLength(1);
  });
  it('loads and reuses one script on class hubs and allows a retry after script failure', () => {
    vi.stubGlobal('location', { hostname: 'fresh-teacher.github.io', pathname: '/p7.html' });
    vi.stubEnv('VITE_ENABLE_ADSENSE', 'true');
    const script = ensureAdsenseScript();
    expect(script?.src).toContain('client=ca-pub-8782637659456848');
    expect(ensureAdsenseScript()).toBe(script);
    script?.dispatchEvent(new Event('error'));
    expect(document.getElementById('ft-adsense')).toBeNull();
    expect(ensureAdsenseScript()).not.toBe(script);
  });
  it('uses the shared script on FreshFlix navigation without widening Library targeting', () => {
    vi.stubGlobal('location', { hostname: 'fresh-teacher.github.io', pathname: '/freshflix/series' });
    vi.stubEnv('VITE_ENABLE_ADSENSE', 'true');
    expect(ensureAdsenseScript()).toBeNull();
    expect(ensureAdsenseScript({ entertainment: true })?.src).toContain('ca-pub-8782637659456848');
  });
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
  it('allows ads on every Library page but leaves FreshFlix to its own script', async () => {
    const { isAdPage } = await import('../lib/adsense');
    expect(isAdPage('/doc/p7-maths-2024')).toBe(true);
    expect(isAdPage('/')).toBe(true);
    expect(isAdPage('/p7.html')).toBe(true);
    expect(isAdPage('/primary/p7')).toBe(true);
    expect(isAdPage('/search')).toBe(true);
    expect(isAdPage('/freshflix')).toBe(false);
    expect(isAdPage('/freshflix/series')).toBe(false);
  });
});
