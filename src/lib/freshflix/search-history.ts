export const FRESHFLIX_RECENT_SEARCH_KEY = "freshflix-recent-searches";
export const FRESHFLIX_POPULAR_SEARCHES = [
  "VJ Junior",
  "VJ Emmy",
  "Action",
  "Horror",
  "Sci-Fi",
  "Korean Series",
];

export function readFreshflixRecentSearches(): string[] {
  try {
    const values: unknown = JSON.parse(localStorage.getItem(FRESHFLIX_RECENT_SEARCH_KEY) ?? "[]");
    return Array.isArray(values)
      ? values.filter((value): value is string => typeof value === "string").slice(0, 6)
      : [];
  } catch {
    return [];
  }
}

export function rememberFreshflixSearch(value: string): string[] {
  const query = value.trim();
  const recent = readFreshflixRecentSearches();
  if (!query) return recent;
  const next = [query, ...recent.filter((item) => item.toLowerCase() !== query.toLowerCase())].slice(0, 6);
  try {
    localStorage.setItem(FRESHFLIX_RECENT_SEARCH_KEY, JSON.stringify(next));
  } catch {
    // Search remains available when browser storage is blocked.
  }
  return next;
}

export function clearFreshflixRecentSearches() {
  try {
    localStorage.removeItem(FRESHFLIX_RECENT_SEARCH_KEY);
  } catch {
    // Search remains available when browser storage is blocked.
  }
}
