import resources from '../src/data/resource-manifest.json';
import { readerCovers } from '../src/lib/bookshop/reader-covers';
import legacy from '../src/data/legacy/manifest.json';
// Checked-in copy of the category list (kept in step by src/test/sitemap.test.ts); the app's own list needs path aliases this file cannot use.
import categorySlugs from '../src/data/freshflix/category-slugs.json';
import { gamesLandingPaths } from '../src/lib/games/seo-paths';
import { documentSeoPaths } from '../src/lib/seo-pages';
import { educationGroups, educationalVideos } from '../src/lib/freshflix/educational-videos';

export const MAX_STATIC_PAGES = 6000;
export function githubPagesPaths() {
  const paths = [...new Set([
    '/', '/library', '/about', '/cookies', '/disclaimer', '/privacy', '/terms', '/search', '/sitemap.xml',
    // Independent Entertainment hub and section entry pages.
    '/jobs', '/jobs/browse', '/jobs/companies', '/jobs/alerts',
    '/entertainment', '/tv', '/tube', '/tube/education/all', '/music', '/games',
    ...['radio', 'tv', 'tube', 'music', 'games'].flatMap(section =>
      ['about', 'disclaimer', 'terms', 'privacy', 'copyright'].map(kind => `/${section}/${kind}`),
    ),
    // Bookmarked legacy Radio/Music redirect paths.
    '/radio/eddykenzo', '/radio/genres/kadongo-kamu',
    '/music/eddykenzo', '/music/genres/kadongo-kamu',
    // Radio/Music entry pages and counter destinations must also exist on static hosting.
    '/radio', '/radio/live', '/radio/discover', '/radio/artists', '/radio/search', '/radio/top-100', '/radio/top10',
    '/radio/about', '/radio/privacy', '/radio/terms', '/radio/copyright',
    '/music/artists', '/music/top-100',
    // Bookshop pages included in sitemap.xml.
    '/bookshop',
    ...readerCovers.map(book => `/bookshop/readers/${book.slug}`),
    '/bookshop/about',
    '/bookshop/blog',
    '/bookshop/help',
    '/bookshop/privacy-policy',
    '/bookshop/sellers',
    '/bookshop/shipping-returns',
    '/bookshop/terms-conditions',
    '/bookshop/shop',
    '/bookshop/shop/alevel',
    '/bookshop/shop/faith',
    '/bookshop/shop/more',
    '/bookshop/shop/nursery',
    '/bookshop/shop/primary',
    '/bookshop/shop/reference',
    '/bookshop/shop/secondary',
    '/bookshop/shop/stationery',
    '/bookshop/shop/stories',
    '/bookshop/shop/university',
    '/bookshop/product-page/arrow-register',
    '/bookshop/post/discover-the-role-of-academic-bookstores-in-kampala',
    '/bookshop/post/discover-the-top-bookshops-kampala-has-to-offer',
    '/bookshop/post/discover-top-academic-bookshops-in-kampala',
    '/bookshop/post/discovering-the-best-local-bookshops-in-kampala',
    '/bookshop/post/find-quality-school-stationery-in-uganda-school-stationery-shopping-tips',
    '/bookshop/post/guide-to-buying-school-supplies-in-uganda',
    '/bookshop/post/top-bookshops-in-kampala-your-guide-to-local-literary-treasures',
    '/bookshop/post/top-tips-for-school-stationery-purchasing-tips-in-uganda',
    '/bookshop/post/why-academic-bookshops-in-kampala-stand-out',
    '/bookshop/post/winners-bookshop-is-now-online-and-here-to-stay',
    // Static entertainment entry pages; individual title links still use the 404.html app shell.
    '/freshflix', '/freshflix/live', '/freshflix/series', '/freshflix/search', '/freshflix/about', '/freshflix/disclaimer',
    '/freshflix/privacy', '/freshflix/terms', '/freshflix/dmca',
    ...categorySlugs.map(slug => `/freshflix/category/${slug}`),
    ...gamesLandingPaths(),
    ...documentSeoPaths(),
    ...educationGroups.map(group => `/tube/education/${group.slug}`),
    ...educationalVideos.map(video => `/tube/lesson/${video.id}`),
    ...educationGroups.map(group => `/freshflix/education/${group.slug}`),
    ...educationalVideos.map(video => `/freshflix/lesson/${video.id}`),
    ...Object.keys(resources).map(path => `/${path}`),
    ...Object.keys(legacy).filter(path => path !== 'index.html').map(path => `/${path}`),
  ])];
  if (paths.length > MAX_STATIC_PAGES) throw new Error('Static page limit exceeded; review the publishing list.');
  return paths;
}
