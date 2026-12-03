import resources from '../src/data/resource-manifest.json';
import legacy from '../src/data/legacy/manifest.json';
// Checked-in copy of the category list (kept in step by src/test/sitemap.test.ts); the app's own list needs path aliases this file cannot use.
import categorySlugs from '../src/data/freshflix/category-slugs.json';

export const MAX_STATIC_PAGES = 2000;
export function githubPagesPaths() {
  const paths = [...new Set(['/', '/about', '/cookies', '/disclaimer', '/privacy', '/terms', '/search', '/sitemap.xml',
    // Entertainment pages listed in the sitemap; movie, series and search pages open through the 404.html app shell.
    '/freshflix', '/freshflix/about', '/freshflix/disclaimer', '/freshflix/dmca', '/freshflix/privacy', '/freshflix/series', '/freshflix/terms',
    ...categorySlugs.map(slug => `/freshflix/category/${slug}`),
    ...Object.keys(resources).map(path => `/${path}`),
    ...Object.keys(legacy).filter(path => path !== 'index.html').map(path => `/${path}`)])];
  if (paths.length > MAX_STATIC_PAGES) throw new Error('Static page limit exceeded; review the publishing list.');
  return paths;
}
