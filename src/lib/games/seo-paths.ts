import categorySlugs from '../../data/games/category-slugs.json';

/** Only landing pages with a real HTML export belong in the Pages sitemap. */
export function gamesCategoryPaths() {
  return categorySlugs.map(slug => `/games/category/${slug}`);
}

export function gamesLandingPaths() {
  return ['/games', ...gamesCategoryPaths(), '/games/tags/christmas', '/games/tags/winter'];
}