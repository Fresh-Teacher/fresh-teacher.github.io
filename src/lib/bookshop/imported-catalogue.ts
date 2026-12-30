import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { createCatalogueReader } from "./catalogue-reader";
import type { BookDetail } from "./catalogue-shards";

export interface ImportedProduct {
  slug: string;
  name: string;
  price: number;
  description: string;
  department: string;
  class: string;
  subject: string;
  brand: string;
  images: { url: string; width: number; height: number }[];
  options: { name: string; choices: string[] }[];
  inStock: boolean;
}

export const catalogueSearch = z.object({
  class: z.string().optional(), subject: z.string().optional(),
  sort: z.string().optional(), q: z.string().optional(),
  seller: z.string().optional(), layout: z.string().optional(),
  page: z.coerce.number().default(1).catch(1),
});
export type CatalogueSearch = z.infer<typeof catalogueSearch>;
export type Department = "all" | "nursery" | "primary" | "secondary" | "alevel" | "university" | "stories" | "reference" | "stationery" | "faith" | "more";

/** `seller` is the offer the visitor chose; `from` is the list to go back to. */
export const productSearch = z.object({ seller: z.string().optional(), from: z.string().optional() });
/** Only a Bookshop list may be a return address, so a crafted link cannot send visitors elsewhere. */
export const returnPath = (from: string | undefined) => from && /^\/bookshop\/(shop|seller)([/?]|$)/.test(from) ? from : "/bookshop/shop";

export const departmentNames: Record<string, string> = {
  nursery: "Nursery", primary: "Primary", secondary: "O' Level",
  alevel: "A' Level", university: "University and law", stories: "Stories and novels",
  reference: "Dictionaries and atlases", stationery: "Stationery and more",
  faith: "Bibles and faith", more: "More finds",
};
export const money = (price: number) => `UGX ${Math.round(price).toLocaleString("en-US")}`;

export function jacketStyle(slug: string) {
  let hash = 7;
  for (const char of slug) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  const colours = [
    ["#FFC629", "#0B1F4B", "#E3173E"], ["#5148E0", "#fff", "#FFC629"],
    ["#E3173E", "#fff", "#FFB8D2"], ["#0B1F4B", "#fff", "#FFC629"],
    ["#087A5B", "#fff", "#FFC629"], ["#FFB8D2", "#0B1F4B", "#E3173E"],
    ["#0E7FA8", "#fff", "#FFC629"], ["#FF7A3D", "#0B1F4B", "#fff"],
  ];
  const palette = colours[hash % colours.length] ?? colours[0]!;
  return { background: palette[0]!, text: palette[1]!, accent: palette[2]!, pattern: (hash >>> 4) % 5 };
}

export function selectCatalogue(products: ImportedProduct[], search: CatalogueSearch) {
  const query = (search.q ?? "").toLowerCase().trim().split(/\s+/).filter(Boolean);
  const items = products.filter(product =>
    (!search.class || product.class === search.class) &&
    (!search.subject || product.subject === search.subject) &&
    query.every(word => `${product.name} ${product.brand} ${product.subject}`.toLowerCase().includes(word)),
  );
  if (search.sort === "low") items.sort((a, b) => a.price - b.price);
  if (search.sort === "high") items.sort((a, b) => b.price - a.price);
  if (search.sort === "az") items.sort((a, b) => a.name.localeCompare(b.name));
  const pages = Math.max(1, Math.ceil(items.length / 36));
  const page = Math.max(1, Math.min(pages, Math.floor(search.page) || 1));
  return { total: items.length, pages, page, products: items.slice((page - 1) * 36, page * 36) };
}

export function bookPageQuery(department: Department, search: CatalogueSearch) {
  // Grid or list is only a view of the same results: never load them again for it.
  const filter = { ...search, layout: undefined };
  return queryOptions({ queryKey: ["book-page", department, filter], queryFn: ({ client }) => createCatalogueReader(client).browseBooks(department, filter), staleTime: Infinity });
}
export function bookDetailQuery(key: string) {
  return queryOptions({ queryKey: ["book-detail", key], queryFn: ({ client }) => createCatalogueReader(client).findBook(key), staleTime: Infinity });
}
export function sellerShelfQuery(book: BookDetail, seller: string) {
  return queryOptions({ queryKey: ["seller-shelf", book.id, seller], queryFn: ({ client }) => createCatalogueReader(client).moreFromSeller(book, seller), staleTime: Infinity });
}
