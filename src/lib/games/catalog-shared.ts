import type { Game } from "./games";

export const CATALOG_PAGE_SIZE = 48;

export type CatalogGameSummary = {
  slug: string;
  title: string;
  category: string;
  thumbnail: string | null;
};

export type CatalogPage = {
  items: CatalogGameSummary[];
  page: number;
  total: number;
  totalPages: number;
};

export type CatalogCategory = {
  name: string;
  slug: string;
  collection: string;
  count: number;
};

export type CatalogCollectionInfo = {
  total: number;
  totalPages: number;
};

export type CatalogManifest = {
  generatedAt: string;
  total: number;
  categories: CatalogCategory[];
  collections: Record<string, CatalogCollectionInfo>;
};

export type GamePageData = {
  game: Game | null;
  related: CatalogGameSummary[];
  total: number;
};

// The search list is stored compactly, because every visitor who searches downloads it:
// categories are numbers, covers on the main provider are only their id, and the slug is
// left out when it follows from the title. scripts/fresh-games/optimize-catalog.py writes it.
export type SearchIndexEntry = [title: string, category: number, cover: string, slug?: string];
export type SearchIndex = { categories: string[]; games: SearchIndexEntry[] };

export function decodeSearchEntry(entry: SearchIndexEntry, categories: string[]): CatalogGameSummary {
  const [title, category, cover, slug] = entry;
  return {
    slug: slug ?? slugifyCatalogValue(title),
    title,
    category: categories[category] ?? "",
    thumbnail: !cover ? null : /^[a-z0-9]+$/.test(cover) ? `https://img.gamemonetize.com/${cover}/512x384.jpg` : cover,
  };
}

/** Covers the main provider serves at exactly the card's 4:3 shape. */
export function coverFillsCard(thumbnail: string | null) {
  return Boolean(thumbnail?.endsWith("/512x384.jpg"));
}

export function slugifyCatalogValue(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100);
}

export function categoryCollection(category: string) {
  return `category/${slugifyCatalogValue(category)}`;
}

const GAME_SHARDS = 2048;

// Game details are spread evenly over many small files, so opening one game reads a few
// kilobytes instead of every game that shares its first letters.
export function gameShardKey(slug: string) {
  let hash = 0x811c9dc5;
  for (let index = 0; index < slug.length; index += 1) {
    hash = Math.imul(hash ^ slug.charCodeAt(index), 0x01000193);
  }
  return ((hash >>> 0) % GAME_SHARDS).toString(16).padStart(3, "0");
}

export function toCatalogSummary(game: Game): CatalogGameSummary {
  return {
    slug: game.slug,
    title: game.title,
    category: game.category,
    thumbnail: game.thumbnail,
  };
}
