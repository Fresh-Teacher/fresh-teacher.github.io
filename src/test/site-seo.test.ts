import { describe, expect, it } from 'vitest';
import { absoluteUrl, breadcrumbJsonLd, classOf, LOGO_URL, pageMeta, SHARE_IMAGE, SITE_URL } from '../lib/site';
import { Route as LibraryRoute } from '../routes/library';
import { Route as HomeRoute } from '../routes/index';
import { SITEMAP_BASE_URL } from '../lib/sitemap';
import { pageTrail } from '../lib/page-seo';
import { readFileSync } from 'node:fs';

describe('public site address', () => {
  it('is the custom domain origin for canonicals and the sitemap', () => {
    expect(SITE_URL).toBe('https://freshteachers.technology');
    expect(SITEMAP_BASE_URL).toBe('https://freshteachers.technology');
  });
  it('robots.txt points crawlers at the production sitemap', () => {
    expect(readFileSync('public/robots.txt', 'utf8')).toContain('Sitemap: https://freshteachers.technology/sitemap.xml');
  });
  it('builds absolute, encoded page URLs', () => {
    expect(absoluteUrl('/menu p3.html')).toBe('https://freshteachers.technology/menu%20p3.html');
    expect(absoluteUrl('about')).toBe('https://freshteachers.technology/about');
  });
});

describe('homepage share previews', () => {
  it('uses the Fresh Teacher logo instead of a class cover', async () => {
    for (const route of [HomeRoute, LibraryRoute]) {
      const head = await route.options.head?.({} as never);
      expect(head?.meta).toContainEqual({ property: 'og:image', content: LOGO_URL });
      expect(head?.meta).toContainEqual({ name: 'twitter:image', content: LOGO_URL });
    }
    expect(LOGO_URL).toMatch(/\/public\/logo-512\.png$/);
  });
});

describe('page meta', () => {
  const head = pageMeta({ path: '/p.6.html', title: 'P6', description: 'd', canonical: '/p6.html' });
  it('emits an absolute canonical and matching og:url', () => {
    expect(head.links).toEqual([{ rel: 'canonical', href: 'https://freshteachers.technology/p6.html' }]);
    expect(head.meta).toContainEqual({ property: 'og:url', content: 'https://freshteachers.technology/p6.html' });
  });
  it('omits generic share images that are not displayed page covers', () => {
    expect(SHARE_IMAGE).toMatch(/^https:\/\/raw\.githubusercontent\.com\/Fresh-Teacher\/.*\/public\/og-image\.jpg$/);
    expect(head.meta.some(tag => 'property' in tag && tag.property === 'og:image')).toBe(false);
    expect(head.meta.some(tag => 'name' in tag && tag.name === 'twitter:image')).toBe(false);
  });
  it('can omit the canonical for hidden pages', () => {
    expect(pageMeta({ path: '/x', title: 't', description: 'd', canonical: false }).links).toEqual([]);
  });
  it('uses the real displayed cover for both social share images', () => {
    const cover = 'https://example.com/primary-one.webp';
    const page = pageMeta({ path: '/p1.html', title: 'Primary One', description: 'Resources', image: cover });
    expect(page.meta).toContainEqual({ property: 'og:image', content: cover });
    expect(page.meta).toContainEqual({ name: 'twitter:image', content: cover });
    expect(pageMeta({ path: '/', title: 'Home', description: 'Resources', image: '/placeholder.png' }).meta.some(tag => 'property' in tag && tag.property === 'og:image')).toBe(false);
  });
});

describe('breadcrumbs', () => {
  it('reads the class from catalog file names', () => {
    expect(classOf('PrimarySevenMTCPastPapers.html')).toBe('p7');
    expect(classOf('EnglishPrimarySevenClassPastPapers.html')).toBe('p7');
    expect(classOf('ChooseSeniorTwoPastPapers.html')).toBe('s2');
    expect(classOf('ChooseTopClassLessonNotes.html')).toBe('top');
    expect(classOf('menu p3.html')).toBe('p3');
    expect(classOf('p.6.html')).toBe('p6');
    expect(classOf('movie.html')).toBeUndefined();
  });
  it('links a document list back to its class page', () => {
    expect(pageTrail('PrimarySevenMTCPastPapers.html', 'Primary Seven MTC Past Papers | Fresh Teacher')).toEqual([
      { name: 'Primary Seven (P7)', path: '/p7.html' },
      { name: 'Primary Seven MTC Past Papers', path: '/PrimarySevenMTCPastPapers.html' },
    ]);
    expect(pageTrail('p7.html', 'x | Fresh Teacher')).toEqual([{ name: 'Primary Seven (P7)', path: '/p7.html' }]);
  });
  it('starts every trail at the absolute homepage', () => {
    const data = JSON.parse(breadcrumbJsonLd([{ name: 'Primary Seven (P7)', path: '/p7.html' }]).children);
    expect(data.itemListElement[0]).toEqual({ '@type': 'ListItem', position: 1, name: 'Home', item: 'https://freshteachers.technology/' });
    expect(data.itemListElement[1].item).toBe('https://freshteachers.technology/p7.html');
  });
});
