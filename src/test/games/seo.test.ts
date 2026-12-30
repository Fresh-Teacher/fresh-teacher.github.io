import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { gamesCollectionHead, gamesDetailHead } from '../../lib/games/seo';
import { gamesCategoryPaths, gamesLandingPaths } from '../../lib/games/seo-paths';
import { githubPagesPaths, MAX_STATIC_PAGES } from '../../../scripts/github-pages-config';
import type { Game } from '../../lib/games/games';

const game: Game = {
  slug: 'tetris', title: 'Tetris', category: 'Puzzle', thumbnail: null,
  provider: 'MacVG', embedUrl: 'https://example.com/tetris',
  instructions: 'Move the blocks.', devices: 'Desktop', orientation: 'Landscape',
  description: 'Arrange falling blocks.',
};

describe('Fresh Games search visibility', () => {
  it('exports every real category and seasonal hub within the static page cap', () => {
    const manifest = JSON.parse(readFileSync('public/fresh-games/data/catalog/manifest.json', 'utf8')) as { categories: { slug: string }[] };
    expect(gamesCategoryPaths()).toEqual(manifest.categories.map(category => `/games/category/${category.slug}`));
    const paths = gamesLandingPaths();
    expect(paths).toHaveLength(24);
    expect(new Set(paths).size).toBe(paths.length);
    expect(githubPagesPaths()).toEqual(expect.arrayContaining(paths));
    expect(githubPagesPaths().length).toBeLessThanOrEqual(MAX_STATIC_PAGES);
    expect(paths).not.toContain('/games/history');
    expect(paths.some(path => path.startsWith('/games/game/'))).toBe(false);
  });

  it('gives a collection matching production canonical and share URLs', () => {
    const head = gamesCollectionHead('/games/category/puzzle', 'Puzzle Games', 'Browse puzzles.', true);
    expect(head.links).toEqual([{ rel: 'canonical', href: 'https://freshteachers.technology/games/category/puzzle' }]);
    expect(head.meta).toContainEqual({ property: 'og:url', content: head.links[0]?.href });
    expect(head.meta).toContainEqual({ property: 'og:site_name', content: 'Fresh Games' });
    const schema = JSON.parse(head.scripts[0]?.children ?? '{}');
    expect(schema['@type']).toBe('CollectionPage');
    expect(schema.url).toBe(head.links[0]?.href);
  });

  it('does not index failed collections or describe them as available', () => {
    const head = gamesCollectionHead('/games', 'Games', 'Browse games.', false);
    expect(head.meta).toContainEqual({ name: 'robots', content: 'noindex' });
    expect(head.scripts).toEqual([]);
  });

  it('describes the actual playable game and escapes embedded markup', () => {
    const head = gamesDetailHead({ ...game, title: 'Tetris </script>' }, 'https://example.com/cover.jpg');
    expect(head.links).toEqual([{ rel: 'canonical', href: 'https://freshteachers.technology/games/game/tetris' }]);
    const script = head.scripts[0]?.children ?? '';
    expect(script).not.toContain('</script>');
    expect(JSON.parse(script)).toMatchObject({ '@type': 'VideoGame', name: 'Tetris </script>', genre: 'Puzzle', description: game.description });
  });

  it('keeps unavailable and missing games out of search results', () => {
    for (const value of [null, { ...game, embedUrl: null }]) {
      const head = gamesDetailHead(value, undefined);
      expect(head.meta).toContainEqual({ name: 'robots', content: 'noindex' });
      expect(head.scripts).toEqual([]);
    }
    expect(gamesDetailHead(null, undefined).links).toEqual([]);
  });
});