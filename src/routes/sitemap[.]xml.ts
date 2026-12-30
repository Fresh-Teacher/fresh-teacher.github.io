import { createFileRoute } from '@tanstack/react-router';
import { getRouterInstance } from '@tanstack/react-start';
import { isSitemapRouteIncluded, publicCatalogPaths, SITEMAP_BASE_URL, sitemapPathForLocation, sitemapStaticPaths, sitemapXML } from '@/lib/sitemap';
import { freshflixCategoryPaths } from '@/lib/freshflix/categories';
import { gamesCategoryPaths } from '@/lib/games/seo-paths';
import { documentSeoPaths } from '@/lib/seo-pages';
import { educationGroups, educationalVideos } from '@/lib/freshflix/educational-videos';

export const Route = createFileRoute('/sitemap.xml')({
  staticData: { sitemap: false },
  server: { handlers: { GET: async () => {
    const router = await getRouterInstance();
    const entries = sitemapStaticPaths(router).map(path => ({ path }));
    if (isSitemapRouteIncluded(router.routesById['/$'])) {
      for (const pathname of publicCatalogPaths()) {
        const location = router.buildLocation({ to: '/$', params: { _splat: pathname.slice(1) }, search: () => ({}), hash: '' });
        const path = sitemapPathForLocation(router, location, '/$');
        if (path) entries.push({ path });
      }
    }
    // Entertainment category hubs (VJs, genres, curated lists) are a fixed, known set.
    for (const pathname of freshflixCategoryPaths()) {
      const location = router.buildLocation({ to: '/freshflix/category/$slug', params: { slug: pathname.split('/').pop() ?? '' }, search: () => ({}), hash: '' });
      const path = sitemapPathForLocation(router, location, '/freshflix/category/$slug');
      if (path) entries.push({ path });
    }
    if (isSitemapRouteIncluded(router.routesById['/games/category/$slug'])) {
      for (const pathname of gamesCategoryPaths()) {
        const location = router.buildLocation({ to: '/games/category/$slug', params: { slug: pathname.split('/').pop() ?? '' }, search: () => ({}), hash: '' });
        const path = sitemapPathForLocation(router, location, '/games/category/$slug');
        if (path) entries.push({ path });
      }
    }
    for (const pathname of documentSeoPaths()) {
      const location = router.buildLocation({ to: '/doc/$slug', params: { slug: pathname.slice('/doc/'.length) }, search: () => ({}), hash: '' });
      const path = sitemapPathForLocation(router, location, '/doc/$slug');
      if (path) entries.push({ path });
    }
    for (const group of educationGroups) {
      const location = router.buildLocation({ to: '/tube/education/$slug', params: { slug: group.slug }, search: { q: '', page: 1 }, hash: '' });
      const path = sitemapPathForLocation(router, { pathname: location.pathname, publicHref: location.pathname }, '/tube/education/$slug');
      if (path) entries.push({ path });
    }
    for (const video of educationalVideos) {
      const location = router.buildLocation({ to: '/tube/lesson/$id', params: { id: video.id }, search: () => ({}), hash: '' });
      const path = sitemapPathForLocation(router, location, '/tube/lesson/$id');
      if (path) entries.push({ path });
    }
    if (!entries.length) return new Response('No public pages included', { status: 404, headers: { 'Cache-Control': 'no-store' } });
    // Catalog extraction/build dates do not describe significant page changes.
    return new Response(sitemapXML(SITEMAP_BASE_URL, entries), { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
  } } },
});