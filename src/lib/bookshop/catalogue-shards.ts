export interface BookSummary {
  id: string; slug: string; title: string; thumbnail: string; price: number | null;
  priceStatus: "priced" | "ask"; currency: string; stockStatus: string;
  classIds: string[]; departments: string[]; subject: string; legacy: boolean;
  author?: string;
  /** Seller ids, the one whose price is shown first. */
  sellers?: string[];
}
export interface BookDetail extends BookSummary {
  author: string; description: string; images: { url: string; width: number; height: number }[];
  /** Imported catalogs name the values either way. */
  options: { name: string; choices?: string[]; terms?: string[] }[];
  sources: { seller: string; sourceUrl: string }[];
  similar?: { id: string; seller: string; title: string; author: string; price: number | null }[];
  /** For each seller, the file under shelf/<seller>/ that holds its most alike items. */
  shelf?: Record<string, number>;
}
export interface BookPage { items: BookSummary[]; total: number; page: number; totalPages: number }
export interface BookFilter { q?: string | undefined; class?: string | undefined; subject?: string | undefined; sort?: string | undefined; page?: number | undefined; seller?: string | undefined }
export const departments = ["nursery", "primary", "secondary", "alevel", "university", "stories", "reference", "stationery", "faith", "more"];
export function matchesBook(book: BookSummary, filter: BookFilter) {
  const words = (filter.q ?? "").toLowerCase().trim().split(/\s+/).filter(Boolean);
  return (!filter.class || book.classIds.includes(filter.class.toLowerCase().replace(/[.\s]/g, ""))) &&
    (!filter.seller || (book.sellers ?? []).includes(filter.seller)) &&
    (!filter.subject || book.subject === filter.subject) &&
    words.every(word => `${book.title} ${book.author ?? ""} ${book.subject}`.toLowerCase().includes(word));
}
export function compareBooks(a: BookSummary, b: BookSummary, sort?: string) {
  if (sort === "low" || sort === "high") {
    if (a.price === null && b.price !== null) return 1;
    if (a.price !== null && b.price === null) return -1;
    const difference = (a.price ?? 0) - (b.price ?? 0);
    if (difference) return sort === "high" ? -difference : difference;
  }
  return a.title.localeCompare(b.title) || a.id.localeCompare(b.id);
}
/** A shared listing carries its first seller's price, so any other seller's price must be asked for. */
export function pricedFor(book: BookSummary, seller: string | undefined): BookSummary {
  return !seller || book.sellers?.[0] === seller ? book : { ...book, price: null, priceStatus: "ask" };
}
/** Orders a seller's items by how much they have in common with the one being viewed. */
export function similarFirst(book: BookSummary, items: BookSummary[]) {
  const words = (title: string) => new Set(title.toLowerCase().split(/[^a-z0-9]+/).filter(word => word.length > 2));
  const own = words(book.title);
  const score = (item: BookSummary) => [...words(item.title)].filter(word => own.has(word)).length * 2
    + (item.departments[0] === book.departments[0] ? 2 : 0) + (book.subject && item.subject === book.subject ? 2 : 0)
    + (item.classIds.some(id => book.classIds.includes(id)) ? 2 : 0);
  return items.filter(item => item.id !== book.id).map(item => ({ item, score: score(item) })).sort((a, b) => b.score - a.score).map(({ item }) => item);
}
export const bookPrice = (book: Pick<BookSummary, "price" | "currency">) => book.price === null ? "Ask for price" : `${book.currency} ${Math.round(book.price).toLocaleString("en-US")}`;