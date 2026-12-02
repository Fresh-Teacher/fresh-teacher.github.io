import { createRootRoute, createRoute, createRouter } from '@tanstack/react-router';
import { describe, expect, it } from 'vitest';
import categorySlugs from '../data/freshflix/category-slugs.json';
import { freshflixCategoryPaths } from '../lib/freshflix/categories';
import { githubPagesPaths } from '../../scripts/github-pages-config';
import { publicCatalogPaths, sitemapStaticPaths, sitemapPathForLocation, sitemapXML } from '../lib/sitemap';

function testRouter() {
  const root = createRootRoute({ staticData: { sitemap: false } });
  const index = createRoute({ getParentRoute: () => root, path: '/', staticData: { sitemap: true } });
  const search = createRoute({ getParentRoute: () => root, path: 'search', staticData: { sitemap: false } });
  const splat = createRoute({ getParentRoute: () => root, path: '$', staticData: { sitemap: true } });
  return createRouter({ routeTree: root.addChildren([index, search, splat]) });
}

describe('public library sitemap', () => {
  it('includes registered public class and catalog pages, not the redirected index alias', () => {
    const paths = publicCatalogPaths();
    expect(paths).toContain('/p1.html');
    expect(paths).toContain('/baby.html');
    expect(paths).toContain('/PrimaryFiveMTCPastPapers.html');
    expect(paths).not.toContain('/index.html');
    expect(new Set(paths).size).toBe(paths.length);
  });
  it('derives static routes from their explicit inclusion decisions', () => {
    expect(sitemapStaticPaths(testRouter())).toEqual(['/']);
  });
  it('allows only registered catalog paths through the library catch-all', () => {
    const router = testRouter();
    expect(sitemapPathForLocation(router, router.buildLocation({ to: '/$', params: { _splat: 'p1.html' } }), '/$')).toBe('/p1.html');
    expect(sitemapPathForLocation(router, router.buildLocation({ to: '/$', params: { _splat: 'menu baby.html' } }), '/$')).toBe('/menu%20baby.html');
    expect(sitemapPathForLocation(router, router.buildLocation({ to: '/$', params: { _splat: 'missing.html' } }), '/$')).toBeUndefined();
  });
  it('uses the supplied production origin and omits fallback modification dates', () => {
    const xml = sitemapXML('https://fresh-teacher.github.io', [{ path: '/' }, { path: '/p1.html' }, { path: '/p1.html' }]);
    expect(xml).toContain('<loc>https://fresh-teacher.github.io/p1.html</loc>');
    expect(xml.match(/<url>/g)).toHaveLength(2);
    expect(xml).not.toContain('<lastmod>');
  });
  it('preserves an authoritative page timestamp when supplied', () => {
    expect(sitemapXML('https://fresh-teacher.github.io', [{ path: '/p1.html', lastmod: '2026-11-01' }])).toContain('<lastmod>2026-11-01</lastmod>');
  });
  it('lists every Freshflix category hub, each with a generated static page', () => {
    const paths = freshflixCategoryPaths();
    expect(paths).toContain('/freshflix/category/luganda-translated');
    expect(paths).toContain('/freshflix/category/vj-junior');
    expect(paths).toContain('/freshflix/category/action-movies');
    expect(new Set(paths).size).toBe(paths.length);
    expect(paths).toEqual(categorySlugs.map(slug => `/freshflix/category/${slug}`));
    expect(githubPagesPaths()).toEqual(expect.arrayContaining(paths));
  });
  it('lets only known category hubs through the category route', () => {
    const root = createRootRoute({ staticData: { sitemap: false } });
    const category = createRoute({ getParentRoute: () => root, path: 'freshflix/category/$slug', staticData: { sitemap: true } });
    const router = createRouter({ routeTree: root.addChildren([category]) });
    expect(sitemapPathForLocation(router, router.buildLocation({ to: '/freshflix/category/$slug', params: { slug: 'vj-junior' } }), '/freshflix/category/$slug')).toBe('/freshflix/category/vj-junior');
    expect(sitemapStaticPaths(router)).toEqual([]);
  });
  it('rejects unsafe paths and repository subpath origins', () => {
    expect(() => sitemapXML('https://fresh-teacher.github.io/repo', [{ path: '/' }])).toThrow();
    expect(() => sitemapXML('https://fresh-teacher.github.io', [{ path: '//example.com' }])).toThrow();
  });
});