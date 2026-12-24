import {
  categoryCollection,
  gameShardKey,
  type CatalogManifest,
  type CatalogPage,
  type GamePageData,
} from "./catalog-shared";
import type { Game } from "./games";
import { canEmbedGame } from "./game-embed";

/** Where the immutable game catalog files are served from. */
export const GAMES_DATA_ROOT = "/fresh-games/data";

export type StaticJsonReader = <T>(pathname: string) => Promise<T | null>;

// One set of catalog reads for the server (asset binding) and for hosts without a
// server (the browser fetches the same files), so both always agree.
export function createCatalogReader(readStaticJson: StaticJsonReader) {
  async function readCatalogPage(collection: string, page: number) {
    return readStaticJson<CatalogPage>(`${GAMES_DATA_ROOT}/catalog/browse/${collection}/${page}.json`);
  }

  async function readCatalogManifest() {
    const manifest = await readStaticJson<CatalogManifest>(`${GAMES_DATA_ROOT}/catalog/manifest.json`);
    if (!manifest) throw new Error("The game catalog is unavailable");
    return manifest;
  }

  async function readGamePage(slug: string): Promise<GamePageData> {
    const [manifest, shard] = await Promise.all([
      readCatalogManifest(),
      readStaticJson<Record<string, Game>>(`${GAMES_DATA_ROOT}/games/${gameShardKey(slug)}.json`),
    ]);
    const candidate = shard?.[slug];
    const game = candidate && canEmbedGame(candidate) ? candidate : null;
    if (!game) {
      const page = await readCatalogPage("all", 2);
      return { game: null, related: (page?.items ?? []).slice(0, 6), total: manifest.total };
    }

    const categoryPage = await readCatalogPage(categoryCollection(game.category), 1);
    const feedPage = categoryPage && categoryPage.totalPages > 1
      ? await readCatalogPage(categoryCollection(game.category), 2)
      : null;
    const related = [...(feedPage?.items ?? []), ...(categoryPage?.items ?? [])]
      .filter((item, index, items) => item.slug !== slug && items.findIndex((other) => other.slug === item.slug) === index)
      .slice(0, 6);
    if (related.length < 6) {
      const firstPage = await readCatalogPage("all", 2);
      for (const item of firstPage?.items ?? []) {
        if (item.slug !== slug && !related.some((existing) => existing.slug === item.slug)) {
          related.push(item);
        }
        if (related.length === 6) break;
      }
    }

    return { game, related, total: manifest.total };
  }

  return { readCatalogPage, readCatalogManifest, readGamePage };
}
