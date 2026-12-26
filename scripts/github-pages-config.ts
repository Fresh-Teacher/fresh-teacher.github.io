import resources from '../src/data/resource-manifest.json';
import legacy from '../src/data/legacy/manifest.json';
// Checked-in copy of the category list (kept in step by src/test/sitemap.test.ts); the app's own list needs path aliases this file cannot use.
import categorySlugs from '../src/data/freshflix/category-slugs.json';
import { gamesLandingPaths } from '../src/lib/games/seo-paths';
import { documentSeoPaths } from '../src/lib/seo-pages';
import { educationGroups, educationalVideos } from '../src/lib/freshflix/educational-videos';

export const MAX_STATIC_PAGES = 6000;
export function githubPagesPaths() {
  const paths = [...new Set(['/', '/about', '/cookies', '/disclaimer', '/privacy', '/terms', '/search', '/sitemap.xml',
    // Radio entry pages and counter destinations must also exist on static hosting.
    '/radio', '/radio/live', '/radio/discover', '/radio/artists', '/radio/search', '/radio/top-100', '/radio/top10',
    '/radio/about', '/radio/privacy', '/radio/terms', '/radio/copyright',
    // Static entertainment entry pages; individual title links still use the 404.html app shell.
    '/freshflix', '/freshflix/live', '/freshflix/series', '/freshflix/search', '/freshflix/about', '/freshflix/disclaimer',
    '/freshflix/privacy', '/freshflix/terms', '/freshflix/dmca',
    ...categorySlugs.map(slug => `/freshflix/category/${slug}`),
    ...gamesLandingPaths(),
    ...documentSeoPaths(),
    ...educationGroups.map(group => `/freshflix/education/${group.slug}`),
    ...educationalVideos.map(video => `/freshflix/lesson/${video.id}`),
    ...Object.keys(resources).map(path => `/${path}`),
    ...Object.keys(legacy).filter(path => path !== 'index.html').map(path => `/${path}`)])];
  if (paths.length > MAX_STATIC_PAGES) throw new Error('Static page limit exceeded; review the publishing list.');
  return paths;
}
