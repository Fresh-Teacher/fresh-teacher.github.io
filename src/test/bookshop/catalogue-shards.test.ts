import { describe, it, expect } from "vitest";
import { bookPrice, compareBooks, matchesBook } from "../../lib/bookshop/catalogue-shards";
import type { BookSummary } from "../../lib/bookshop/catalogue-shards";
const book: BookSummary = { id: "a", slug: "a", title: "Primary Mathematics", thumbnail: "", price: null, priceStatus: "ask", currency: "UGX", stockStatus: "NOT_CONFIRMED", classIds: ["p7"], departments: ["primary"], subject: "Mathematics", legacy: false };
describe("Enriched catalog rules", () => {
  it("keeps a missing price as Ask for price, not zero", () => expect(bookPrice(book)).toBe("Ask for price"));
  it("maps the existing P.7 filter to source p7 classes", () => expect(matchesBook(book, { class: "P.7" })).toBe(true));
  it("does not invent a class for unclassified books", () => expect(matchesBook({ ...book, classIds: [] }, { class: "P.7" })).toBe(false));
  it("places missing prices after priced books in both price sorts", () => {
    for (const sort of ["low", "high"]) expect(compareBooks(book, { ...book, price: 4000 }, sort)).toBeGreaterThan(0);
  });
});