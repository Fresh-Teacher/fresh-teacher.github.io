import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AdSenseHead } from '@/components/adsense-head';
import { adsenseBootstrap } from '@/lib/adsense';
import tracking from '@/data/site-tracking.json';

afterEach(() => vi.unstubAllEnvs());

describe('GitHub Pages AdSense head', () => {
  it.each(['https://fresh-teacher.github.io', 'https://fresh-teacher.github.io/'])('emits the publisher tag without an extra workflow flag for %s', origin => {
    vi.stubEnv('PROD', true);
    vi.stubEnv('VITE_PUBLIC_SITE_URL', origin);
    vi.stubEnv('VITE_ADSENSE_STATIC_HEAD', '');
    const html = renderToStaticMarkup(<head><AdSenseHead pathname="/" /></head>);
    const document = new DOMParser().parseFromString(html, 'text/html');
    expect(document.head.querySelectorAll('script[src]')).toHaveLength(1);
    expect(document.head.querySelector('script')?.getAttribute('src')).toBe(tracking.adsenseScript);
    expect(renderToStaticMarkup(<AdSenseHead pathname="/privacy" />)).toBe('');
  });

  it('emits the publisher tag on the custom Pages domain', () => {
    vi.stubEnv('PROD', true);
    vi.stubEnv('VITE_PUBLIC_SITE_URL', 'https://freshteachers.technology');
    vi.stubEnv('VITE_GITHUB_PAGES', 'true');
    vi.stubEnv('VITE_ADSENSE_STATIC_HEAD', '');
    const html = renderToStaticMarkup(<head><AdSenseHead pathname="/" /></head>);
    const document = new DOMParser().parseFromString(html, 'text/html');
    expect(document.head.querySelector('script')?.getAttribute('src')).toBe(tracking.adsenseScript);
  });

  it('does not expose the direct tag in development even with the Pages origin', () => {
    vi.stubEnv('PROD', false);
    vi.stubEnv('VITE_PUBLIC_SITE_URL', 'https://fresh-teacher.github.io');
    vi.stubEnv('VITE_ADSENSE_STATIC_HEAD', '');
    const html = renderToStaticMarkup(<head><AdSenseHead pathname="/" /></head>);
    const document = new DOMParser().parseFromString(html, 'text/html');
    expect(document.head.querySelector('script[src]')).toBeNull();
  });

  it.each(['/', '/p6.html', '/radio', '/freshflix', '/games'])('includes the exact publisher tag in raw HTML for %s', pathname => {
    vi.stubEnv('VITE_ADSENSE_STATIC_HEAD', 'true');
    const html = renderToStaticMarkup(<head><AdSenseHead pathname={pathname} /></head>);
    const document = new DOMParser().parseFromString(html, 'text/html');
    const scripts = document.head.querySelectorAll('script');
    expect(scripts).toHaveLength(1);
    const script = scripts[0];
    expect(script?.getAttribute('src')).toBe(tracking.adsenseScript);
    expect(script?.hasAttribute('async')).toBe(true);
    expect(script?.getAttribute('crossorigin')).toBe('anonymous');
    expect(script?.id).toBe('ft-adsense');
  });

  it.each(['/privacy', '/games/about', '/freshflix/terms'])('keeps ads off legal and utility pages: %s', pathname => {
    vi.stubEnv('VITE_ADSENSE_STATIC_HEAD', 'true');
    expect(renderToStaticMarkup(<AdSenseHead pathname={pathname} />)).toBe('');
  });

  it('keeps normal builds behind the production hostname guard', () => {
    vi.stubEnv('VITE_ADSENSE_STATIC_HEAD', '');
    const html = renderToStaticMarkup(<head><AdSenseHead pathname="/" /></head>);
    const document = new DOMParser().parseFromString(html, 'text/html');
    expect(document.querySelector('script[src]')).toBeNull();
    const run = new Function('window', 'document', adsenseBootstrap);
    run({ location: { hostname: 'localhost', pathname: '/' } }, document);
    run({ location: { hostname: 'id-preview--example.lovable.app', pathname: '/' } }, document);
    expect(document.querySelector('script[src]')).toBeNull();
  });

  it('does not inject a duplicate when the exported tag is already present', () => {
    vi.stubEnv('VITE_ADSENSE_STATIC_HEAD', 'true');
    const html = renderToStaticMarkup(<head><AdSenseHead pathname="/freshflix" /></head>);
    const document = new DOMParser().parseFromString(html, 'text/html');
    new Function('window', 'document', adsenseBootstrap)({ location: { hostname: 'fresh-teacher.github.io', pathname: '/freshflix' } }, document);
    expect(document.querySelectorAll('script[src]')).toHaveLength(1);
  });
});