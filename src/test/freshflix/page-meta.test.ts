import { describe, expect, it } from 'vitest';
import { freshflixHead, freshflixHomeSchema, FRESHFLIX_SHARE_IMAGE } from '@/lib/freshflix/page-meta';
import { pageMeta } from '@/lib/site';

describe('separate public search identities', () => {
  it('self-references Freshflix on the production domain', () => {
    const head = freshflixHead({ path: '/freshflix/movie/550', title: 'Movie', description: 'Details' });
    expect(head.links).toEqual([{ rel: 'canonical', href: 'https://fresh-teacher.github.io/freshflix/movie/550' }]);
    expect(head.meta).toContainEqual({ property: 'og:url', content: 'https://fresh-teacher.github.io/freshflix/movie/550' });
  });
  it('does not change Library canonicals or its share-image policy', () => {
    const head = pageMeta({ path: '/p7.html', title: 'P7', description: 'Resources' });
    expect(head.links[0]?.href).toBe('https://fresh-teacher.github.io/p7.html');
    expect(head.meta.some(tag => 'property' in tag && tag.property === 'og:image')).toBe(false);
  });
  it('keeps a real movie cover instead of replacing it with generic branding', () => {
    const image = 'https://image.tmdb.org/t/p/w780/real-cover.jpg';
    const head = freshflixHead({ path: '/freshflix/movie/550', title: 'Movie', description: 'Details', image });
    expect(head.meta).toContainEqual({ property: 'og:image', content: image });
    expect(head.meta).toContainEqual({ name: 'twitter:image', content: image });
  });
  it('uses an absolute branded fallback for pages without movie artwork', () => {
    const head = freshflixHead({ path: '/freshflix/privacy', title: 'Privacy', description: 'Privacy' });
    expect(new URL(FRESHFLIX_SHARE_IMAGE).protocol).toBe('https:');
    expect(head.meta).toContainEqual({ property: 'og:image', content: FRESHFLIX_SHARE_IMAGE });
    expect(head.meta).toContainEqual({ name: 'twitter:image', content: FRESHFLIX_SHARE_IMAGE });
  });
  it('scopes Freshflix structured identity and search to entertainment', () => {
    const schema = freshflixHomeSchema();
    const site = schema['@graph'][0];
    expect(site?.url).toBe('https://fresh-teacher.github.io/freshflix');
    expect(site?.potentialAction?.target.urlTemplate).toBe('https://fresh-teacher.github.io/freshflix/search?q={search_term_string}');
  });
  it('excludes personal lists and search-result variants without blocking browsing', () => {
    const head = freshflixHead({ path: '/freshflix/watchlist', title: 'List', description: 'Saved', noindex: true });
    expect(head.meta).toContainEqual({ name: 'robots', content: 'noindex, follow' });
    expect(freshflixHead({ path: '/freshflix', title: 'Movies', description: 'Browse' }).meta.some(tag => 'name' in tag && tag.name === 'robots')).toBe(false);
  });
});