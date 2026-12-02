import { absoluteUrl } from '@/lib/site';
import share from '@/assets/freshflix/freshflix-share-logo.jpg.asset.json';

// Social crawlers need an absolute address; this asset is served by the published app.
export const FRESHFLIX_SHARE_IMAGE = import.meta.env['VITE_MOVIE_DATA_ORIGIN']
  ? absoluteUrl(share.url)
  : new URL(share.url, 'https://fresh-teacher-hub.lovable.app').href;
export const FRESHFLIX_TITLE = 'FRESHFLIX — Luganda Translated Movies & TV Shows';
export const FRESHFLIX_DESCRIPTION = 'Explore Luganda translated movies by VJ Junior, VJ Emmy and more on Freshflix, plus TV series, cast information and trailers.';

export function freshflixHead({ path, title, description, image, type = 'website', noindex = false }: {
  path: string; title: string; description: string; image?: string | null; type?: string; noindex?: boolean;
}) {
  const url = absoluteUrl(path);
  const cover = image && /^https:\/\//.test(image) ? image : FRESHFLIX_SHARE_IMAGE;
  return {
    links: [{ rel: 'canonical', href: url }],
    meta: [
      { title }, { name: 'description', content: description },
      { property: 'og:title', content: title }, { property: 'og:description', content: description },
      { property: 'og:type', content: type }, { property: 'og:url', content: url },
      { property: 'og:site_name', content: 'Freshflix' }, { property: 'og:locale', content: 'en_UG' },
      { property: 'og:image', content: cover }, { property: 'og:image:alt', content: image ? title : 'Freshflix — Luganda movies and TV shows' },
      { name: 'twitter:card', content: 'summary_large_image' }, { name: 'twitter:title', content: title },
      { name: 'twitter:description', content: description }, { name: 'twitter:image', content: cover },
      ...(noindex ? [{ name: 'robots', content: 'noindex, follow' }] : []),
    ],
  };
}

export function freshflixHomeSchema() {
  const url = absoluteUrl('/freshflix');
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebSite', '@id': `${url}#website`, name: 'Freshflix', alternateName: 'FRESHFLIX', url,
        description: FRESHFLIX_DESCRIPTION, inLanguage: ['en', 'lg'],
        potentialAction: { '@type': 'SearchAction', target: { '@type': 'EntryPoint', urlTemplate: `${absoluteUrl('/freshflix/search')}?q={search_term_string}` }, 'query-input': 'required name=search_term_string' } },
      { '@type': 'CollectionPage', '@id': `${url}#page`, url, name: FRESHFLIX_TITLE, description: FRESHFLIX_DESCRIPTION,
        isPartOf: { '@id': `${url}#website` } },
    ],
  };
}
