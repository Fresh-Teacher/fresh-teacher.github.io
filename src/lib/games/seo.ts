import { absoluteUrl, breadcrumbJsonLd, pageMeta } from '../site';
import type { Game } from './games';

function structuredData(value: object) {
  return { type: 'application/ld+json', children: JSON.stringify(value).replace(/</g, '\\u003c') };
}

/** Leaf metadata only: the games layout must never add another canonical link. */
export function gamesPageMeta(path: string, title: string, description: string) {
  const head = pageMeta({ path, title, description });
  return {
    ...head,
    meta: head.meta.map(tag => 'property' in tag && tag.property === 'og:site_name'
      ? { property: 'og:site_name', content: 'Fresh Games' } : tag),
  };
}

export function gamesCollectionHead(path: string, title: string, description: string, available: boolean) {
  const head = gamesPageMeta(path, title, description);
  return {
    ...head,
    meta: [...head.meta, ...(!available ? [{ name: 'robots', content: 'noindex' }] : [])],
    scripts: available ? [
      structuredData({
        '@context': 'https://schema.org', '@type': 'CollectionPage',
        name: title, description, url: absoluteUrl(path),
        isPartOf: { '@type': 'WebSite', name: 'Fresh Games', url: absoluteUrl('/games') },
      }),
      breadcrumbJsonLd(path === '/games' ? [{ name: 'Fresh Games', path }]
        : [{ name: 'Fresh Games', path: '/games' }, { name: title, path }]),
    ] : [],
  };
}

export function gamesDetailHead(game: Game | null | undefined, cover: string | undefined) {
  const path = game ? `/games/game/${game.slug}` : '/games';
  const title = game ? `${game.title} — Play Online | Fresh Games` : 'Game — Fresh Games';
  const description = game?.embedUrl
    ? `Play ${game.title} free in your browser. No download or sign-up required.`
    : `${game?.title ?? 'This game'} is not connected for in-site play yet. Discover other playable games on Fresh Games.`;
  const head = gamesPageMeta(path, title, description);
  return {
    ...head,
    // Missing records have no canonical identity and must not claim to be the homepage.
    links: game ? head.links : [],
    meta: [
      ...head.meta,
      ...(cover?.startsWith('https://') ? [
        { property: 'og:image', content: cover }, { name: 'twitter:image', content: cover },
      ] : []),
      ...(!game?.embedUrl ? [{ name: 'robots', content: 'noindex' }] : []),
    ],
    scripts: game?.embedUrl ? [
      structuredData({
        '@context': 'https://schema.org', '@type': 'VideoGame',
        name: game.title, url: absoluteUrl(path),
        description: game.description || description, genre: game.category,
        ...(cover?.startsWith('https://') ? { image: cover } : {}),
      }),
      breadcrumbJsonLd([{ name: 'Fresh Games', path: '/games' }, { name: game.title, path }]),
    ] : [],
  };
}