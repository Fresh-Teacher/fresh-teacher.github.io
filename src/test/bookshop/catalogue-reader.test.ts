import { QueryClient } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createCatalogueReader } from "../../lib/bookshop/catalogue-reader";
import { departments } from "../../lib/bookshop/catalogue-shards";
import type { BookSummary } from "../../lib/bookshop/catalogue-shards";

const book: BookSummary = { id: "a", slug: "a", title: "Primary Mathematics", thumbnail: "", price: null, priceStatus: "ask", currency: "UGX", stockStatus: "NOT_CONFIRMED", classIds: ["p7"], departments: ["primary"], subject: "Mathematics", legacy: false };
const clients: QueryClient[] = [];
function reader(files: Record<string, unknown>) {
  const fetcher = vi.fn(async (url: string) => new Response(JSON.stringify(files[url] ?? null), { status: url in files ? 200 : 404, headers: { "Content-Type": "application/json" } }));
  vi.stubGlobal("fetch", fetcher);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  clients.push(client);
  return { ...createCatalogueReader(client), fetcher };
}
afterEach(() => { clients.forEach(client => client.clear()); clients.length = 0; vi.unstubAllGlobals(); });
describe("Direct public catalog loading", () => {
  it("reads only the requested browse page and reuses the visitor cache", async () => {
    const page = { items: [book], total: 25, page: 2, totalPages: 2 };
    const r = reader({ "/bookshop/catalogue-data/browse/all/2.json": page });
    expect(await r.browseBooks("all", { page: 2 })).toEqual(page);
    await r.browseBooks("all", { page: 2 });
    expect(r.fetcher.mock.calls.map(call => call[0])).toEqual(["/bookshop/catalogue-data/browse/all/2.json"]);
  });
  it("filters a department locally while retaining unpriced books", async () => {
    const r = reader({ "/bookshop/catalogue-data/search/primary.json": [book, { ...book, id: "b", classIds: [] }] });
    const result = await r.browseBooks("primary", { class: "P.7", q: "Mathematics" });
    expect(result.total).toBe(1);
    expect(result.items).toEqual([book]);
    expect(r.fetcher.mock.calls.map(call => call[0])).toEqual(["/bookshop/catalogue-data/search/primary.json"]);
  });
  it("starts every department search index together instead of waiting one by one", async () => {
    const files: Record<string, unknown> = {};
    for (const dept of departments) files[`/bookshop/catalogue-data/search/${dept}.json`] = dept === "primary" ? [book] : [];
    const r = reader(files);
    const pending = r.browseBooks("all", { q: "Mathematics" });
    expect(r.fetcher).toHaveBeenCalledTimes(departments.length);
    expect((await pending).items).toEqual([book]);
  });
  it("counts shared-department books once in an all-shop search", async () => {
    const shared = { ...book, departments: ["primary", "more"] };
    const files: Record<string, unknown> = {};
    for (const dept of departments) files[`/bookshop/catalogue-data/search/${dept}.json`] = ["primary", "more"].includes(dept) ? [shared] : [];
    expect((await reader(files).browseBooks("all", { q: "Mathematics" })).total).toBe(1);
  });
  it("does not disguise a missing browse shard as an empty shop", async () => {
    await expect(reader({}).browseBooks("all", {})).rejects.toThrow("catalog page");
  });
  it("looks up details using only the matching lookup and detail shards", async () => {
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("a"));
    const prefix = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("").slice(0, 3);
    const detail = { ...book, description: "A book", author: "", images: [], sources: [], options: [] };
    const r = reader({ [`/bookshop/catalogue-data/lookup/${prefix}.json`]: { a: ["abc", "a"] }, "/bookshop/catalogue-data/books/abc.json": { a: detail } });
    expect(await r.findBook("a")).toEqual(detail);
    expect(r.fetcher).toHaveBeenCalledTimes(2);
    expect(await r.findBook("../bad")).toBeNull();
    expect(r.fetcher).toHaveBeenCalledTimes(2);
  });
});
