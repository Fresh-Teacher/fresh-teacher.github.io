import { decodeSearchEntry, type CatalogGameSummary, type SearchIndex } from "./catalog-shared";

type SearchRequest = {
  id: number;
  query: string;
};

type SearchResponse = {
  id: number;
  items: CatalogGameSummary[];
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

function searchIndex({ categories, games }: SearchIndex, query: string) {
  const normalizedQuery = query.toLowerCase();
  const terms = normalizedQuery.split(/\s+/).filter(Boolean).slice(0, 8);
  const firstTerm = terms[0] ?? "";
  const normalizedCategories = categories.map((category) => category.toLowerCase());
  const matches: Array<{ index: number; title: string; score: number }> = [];

  for (let index = 0; index < games.length; index += 1) {
    const entry = games[index];
    if (!entry) continue;
    const normalizedTitle = entry[0].toLowerCase();
    const haystack = `${normalizedTitle} ${normalizedCategories[entry[1]] ?? ""}`;
    if (!terms.every((term) => haystack.includes(term))) continue;
    const score = normalizedTitle === normalizedQuery
      ? 0
      : normalizedTitle.startsWith(firstTerm)
        ? 1
        : normalizedTitle.includes(firstTerm)
          ? 2
          : 3;
    matches.push({ index, title: entry[0], score });
  }

  // Only the shown matches are expanded into full cards.
  const items: CatalogGameSummary[] = [];
  for (const match of matches.sort((a, b) => a.score - b.score || a.title.localeCompare(b.title)).slice(0, 60)) {
    const entry = games[match.index];
    if (entry) items.push(decodeSearchEntry(entry, categories));
  }
  return items;
}

scope.onmessage = async (event) => {
  const { id, query } = event.data;
  try {
    const entries = await loadIndex();
    scope.postMessage({ id, items: searchIndex(entries, query), error: null });
  } catch {
    indexPromise = null;
    scope.postMessage({ id, items: [], error: "Search is unavailable right now. Please try again." });
  }
};
