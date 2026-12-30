import { readFileSync } from 'node:fs';
import { describe, expect, it, vi, afterEach } from 'vitest';
import documents from '../data/seo-document-pages.json';
import { documentSeoPaths, exportedPagePath, MAX_DOCUMENT_SEO_PAGES } from '../lib/seo-pages';
import { documentSlug } from '../lib/document-metadata';
import { githubPagesPaths, MAX_STATIC_PAGES } from '../../scripts/github-pages-config';
import { sitemapXML } from '../lib/sitemap';
import { absoluteUrl } from '../lib/site';
import type { ResourceRecord } from '../lib/resources';

afterEach(() => vi.unstubAllEnvs());

describe('bounded content discovery', () => {
  it('exports 48 unique existing document identities across all 16 school classes', () => {
    const paths = documentSeoPaths();
    expect(paths).toHaveLength(MAX_DOCUMENT_SEO_PAGES);
    expect(new Set(paths).size).toBe(48);
    expect(new Set(documents.map(page => page.class)).size).toBe(16);
    const classes = ['baby', 'middle', 'top', ...Array.from({ length: 7 }, (_, i) => `p${i + 1}`), ...Array.from({ length: 6 }, (_, i) => `s${i + 1}`)];
    const originals = classes.flatMap(key => JSON.parse(readFileSync(`src/data/integrated-documents/asbat-${key}.json`, 'utf8')) as { item: ResourceRecord }[]);
    const slugs = new Set(originals.map(entry => documentSlug(entry.item)));
    for (const page of documents) expect(slugs.has(page.slug), page.slug).toBe(true);
    expect(githubPagesPaths()).toEqual(expect.arrayContaining(paths));
    expect(githubPagesPaths().length).toBeLessThanOrEqual(MAX_STATIC_PAGES);
  });
  it('uses final directory URLs in static-export canonicals and sitemap entries', () => {
    vi.stubEnv('VITE_GITHUB_PAGES', 'true');
    expect(absoluteUrl('/radio')).toBe('https://freshteachers.technology/radio/');
    expect(absoluteUrl('/games/category/puzzle')).toBe('https://freshteachers.technology/games/category/puzzle/');
    expect(sitemapXML('https://freshteachers.technology', [{ path: '/radio' }])).toContain('<loc>https://freshteachers.technology/radio/</loc>');
    expect(absoluteUrl('/p1.html')).toBe('https://freshteachers.technology/p1.html');
  });
  it('leaves non-Pages builds, file paths, query links and already-final paths alone', () => {
    expect(exportedPagePath('/radio', false)).toBe('/radio');
    for (const path of ['/', '/radio/', '/p1.html', '/search?query=science', '/logo-512.png']) {
      expect(exportedPagePath(path, true)).toBe(path);
    }
  });
});