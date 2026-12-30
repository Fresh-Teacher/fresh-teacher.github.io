import type { QueryClient } from "@tanstack/react-query";
import { compareBooks, departments, matchesBook, pricedFor, similarFirst } from "./catalogue-shards";
import { findSeller } from "./sellers";
import type { BookDetail, BookFilter, BookPage, BookSummary } from "./catalogue-shards";

// Relative URLs are fetched only by browser loaders (catalog routes disable SSR).
// QueryClient owns a bounded, per-visitor cache; there is no global catalog cache.
export async function fetchCatalogueAsset<T>(path: string): Promise<T | null> {
  const response = await fetch(`/bookshop/catalogue-data/${path}.json`, { headers: { Accept: "application/json" } });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error("The catalog could not be loaded. Please try again.");
  try {
    return await response.json() as T;
  } catch {
    throw new Error("The catalog could not be loaded. Please try again.");
  }
}

export function createCatalogueReader(client: QueryClient) {
  const asset = <T>(path: string) => client.ensureQueryData<T | null>({
    queryKey: ["catalogue-asset", path],
    queryFn: () => fetchCatalogueAsset<T>(path),
    staleTime: Infinity,
    gcTime: 5 * 60_000,
  });
  /** Loads the search index early, so the first search answers sooner. */
  const warmSearch = () => Promise.all(departments.map(dept => asset<BookSummary[]>(`search/${dept}`)));
  async function browseBooks(department: string, filter: BookFilter): Promise<BookPage> {
    // Only known sellers have prebuilt pages; an unknown one falls through to an empty search.
    const sellerPages = department === "all" && findSeller(filter.seller) !== undefined;
    const key = sellerPages ? `seller/${filter.seller}` : department === "all" ? "all" : `department/${department}`;
    const requested = Math.max(1, Math.floor(filter.page ?? 1));
    if (!filter.q?.trim() && !filter.class && !filter.subject && !filter.sort && (!filter.seller || sellerPages)) {
      // A page shard already contains its total and page count: no manifest request.
      let page = requested;
      let result = await asset<BookPage>(`browse/${key}/${page}`);
      if (!result && requested > 1) {
        // Only out-of-range URLs need an extra read to recover the last page.
        const first = await asset<BookPage>(`browse/${key}/1`);
        if (!first) throw new Error("The catalog page could not be loaded. Please try again.");
        page = Math.min(requested, first.totalPages);
        result = page === 1 ? first : await asset<BookPage>(`browse/${key}/${page}`);
      }
      if (!result) throw new Error("The catalog page could not be loaded. Please try again.");
      return result;
    }
    // Search only when needed. Department indexes arrive together, while only
    // the requested page's leading candidates are retained for the result.
    const capacity = requested * 24;
    const deptNames = department === "all" ? departments : [department];
    const indexes = await Promise.all(deptNames.map(async dept => {
      const rows = await asset<BookSummary[]>(`search/${dept}`);
      if (!rows) throw new Error("The catalog index could not be loaded. Please try again.");
      return { dept, rows };
    }));
    let candidates: BookSummary[] = []; let count = 0;
    for (const { dept, rows } of indexes) {
      for (const row of rows) {
        if (department === "all" && row.departments[0] !== dept) continue;
        if (!matchesBook(row, filter)) continue;
        count++;
        candidates.push(pricedFor(row, filter.seller));
        if (candidates.length > capacity + 24) {
          candidates.sort((a, b) => compareBooks(a, b, filter.sort));
          candidates.length = capacity;
        }
      }
    }
    candidates.sort((a, b) => compareBooks(a, b, filter.sort));
    const totalPages = Math.max(1, Math.ceil(count / 24));
    const page = Math.min(requested, totalPages);
    return { items: candidates.slice((page - 1) * 24, page * 24), total: count, page, totalPages };
  }
  async function findBook(key: string): Promise<BookDetail | null> {
    if (!/^[a-z0-9][a-z0-9-]*$/.test(key)) return null;
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key));
    const prefix = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("").slice(0, 3);
    const lookup = await asset<Record<string, [string, string]>>(`lookup/${prefix}`);
    const location = lookup?.[key];
    if (!location) return null;
    const details = await asset<Record<string, BookDetail>>(`books/${location[0]}`);
    return details?.[location[1]] ?? null;
  }
  async function moreFromSeller(book: BookDetail, seller: string): Promise<BookSummary[]> {
    const shelf = book.shelf?.[seller];
    if (shelf === undefined || !findSeller(seller)) return [];
    return similarFirst(book, await asset<BookSummary[]>(`shelf/${seller}/${shelf}`) ?? []).slice(0, 8);
  }
  return { warmSearch, browseBooks, findBook, moreFromSeller };
}
