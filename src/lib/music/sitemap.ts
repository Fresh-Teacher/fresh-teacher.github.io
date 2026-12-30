import { withOrigin } from './catalog';
import { PAGE_SIZE } from './types';
import type { HomeData } from './home';

export interface SitemapEntry {
  path: string;
  changeFrequency?: 'daily' | 'weekly' | 'monthly' | 'yearly';
  priority?: string;
}

/** Pages that answer directly. /top10, /eddykenzo and /genres/kadongo-kamu only redirect, so they stay out. */
const STATIC_PAGES: SitemapEntry[] = [
  { path: '/', changeFrequency: 'daily', priority: '1.0' },
  { path: '/artists?letter=All&page=1', changeFrequency: 'daily', priority: '0.9' },
  { path: '/about', changeFrequency: 'monthly', priority: '0.5' },
  { path: '/privacy', changeFrequency: 'yearly', priority: '0.3' },
  { path: '/terms', changeFrequency: 'yearly', priority: '0.3' },
  { path: '/copyright', changeFrequency: 'yearly', priority: '0.3' },
];

/** Every address a crawler should be told about, in the order it should read them. */
export function sitemapEntries(home: HomeData): SitemapEntry[] {
  const entries: SitemapEntry[] = [...STATIC_PAGES];

  entries.push({ path: '/top-100', changeFrequency: 'weekly', priority: '0.9' });
  const chartPages = Math.max(1, Math.ceil(home.countdown.length / PAGE_SIZE));
  for (let page = 2; page <= chartPages; page++) {
    entries.push({ path: `/top-100?page=${page}`, changeFrequency: 'weekly', priority: '0.7' });
  }

  for (const collection of home.collections) {
    entries.push({ path: `/mix/${collection.id}`, changeFrequency: 'weekly', priority: '0.8' });
    const pages = Math.max(1, Math.ceil(collection.tracks.length / PAGE_SIZE));
    for (let page = 2; page <= pages; page++) {
      entries.push({ path: `/mix/${collection.id}?page=${page}`, changeFrequency: 'weekly', priority: '0.6' });
    }
  }

  const seen = new Set<string>();
  for (const artist of [...home.artists, ...home.icons]) {
    if (seen.has(artist.id)) continue;
    seen.add(artist.id);
    entries.push({ path: `/artist/${artist.id}`, changeFrequency: 'weekly', priority: '0.8' });
  }

  return entries;
}

const XML_ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' };

function escapeXml(value: string) {
  return value.replace(/[&<>"']/g, character => XML_ESCAPES[character] ?? character);
}

/** A crawler only accepts absolute addresses, so an unknown origin yields an empty set, never relative paths. */
export function sitemapXml(origin: string, home: HomeData) {
  const urls = sitemapEntries(home)
    .map(entry => ({ entry, url: withOrigin(origin, entry.path) }))
    .filter(item => /^https?:\/\//.test(item.url));
  const body = urls.map(({ entry, url }) => [
    '  <url>',
    `    <loc>${escapeXml(url)}</loc>`,
    entry.changeFrequency ? `    <changefreq>${entry.changeFrequency}</changefreq>` : undefined,
    entry.priority ? `    <priority>${entry.priority}</priority>` : undefined,
    '  </url>',
  ].filter(Boolean).join('\n')).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}

/** Crawler rules plus a pointer at the sitemap on this site's own address. */
export function robotsTxt(origin: string) {
  const sitemap = withOrigin(origin, '/sitemap.xml');
  const lines = [
    'User-agent: Googlebot',
    'Allow: /',
    '',
    'User-agent: Bingbot',
    'Allow: /',
    '',
    'User-agent: Twitterbot',
    'Allow: /',
    '',
    'User-agent: facebookexternalhit',
    'Allow: /',
    '',
    'User-agent: *',
    'Allow: /',
  ];
  if (/^https?:\/\//.test(sitemap)) lines.push('', `Sitemap: ${sitemap}`);
  return `${lines.join('\n')}\n`;
}
