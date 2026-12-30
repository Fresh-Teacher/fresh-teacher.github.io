import { type CatalogGameSummary, type SearchIndex } from "./catalog-shared";
import { searchGameIndex } from './catalog-search';

type SearchRequest = {
  id: number;
  query: string;
  limit: number;
  category: string;
};

type SearchResponse = {
  id: number;
  items: CatalogGameSummary[];
  total: number;
  error: string | null;
};

const scope = self as unknown as {
  onmessage: ((event: MessageEvent<SearchRequest>) => void) | null;
  postMessage: (message: SearchResponse) => void;
};

let indexPromise: Promise<SearchIndex> | null = null;

function loadIndex() {
  indexPromise ??= fetch("/fresh-games/data/catalog/search.json").then((response) => {
    if (!response.ok) throw new Error("Search index unavailable");
    return response.json() as Promise<SearchIndex>;
  });
  return indexPromise;
}

scope.onmessage = async (event) => {
  const { id, query, limit, category } = event.data;
  try {
    const entries = await loadIndex();
    scope.postMessage({ id, ...searchGameIndex(entries, query, limit, category), error: null });
  } catch {
    indexPromise = null;
    scope.postMessage({ id, items: [], total: 0, error: "Search is unavailable right now. Please try again." });
  }
};
