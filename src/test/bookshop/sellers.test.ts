import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { matchesBook, pricedFor, similarFirst } from "@/lib/bookshop/catalogue-shards";
import type { BookPage, BookSummary } from "@/lib/bookshop/catalogue-shards";
import { bookOffers, findSeller, sellers, sellerWhatsApp, splitOffers } from "@/lib/bookshop/sellers";
import { returnPath } from "@/lib/bookshop/imported-catalogue";
import counts from "../../../public/bookshop/catalogue-data/sellers.json";

describe("Bookshop marketplace", () => {
  it("has a directory entry and listing pages for every seller in the catalog", () => {
    expect(sellers.map(seller => seller.id).sort()).toEqual(Object.keys(counts).sort());
    for (const { id } of sellers) expect(existsSync(`public/bookshop/catalogue-data/browse/seller/${id}/1.json`)).toBe(true);
  });
  it("sends an enquiry to the seller, not to Fresh Teacher", () => {
    for (const seller of sellers) {
      const link = sellerWhatsApp(seller, { title: "Atlas", quantity: 2, url: seller.website });
      if (seller.whatsapp) expect(link).toContain(`wa.me/${seller.whatsapp}?`);
      else expect(link).toBeUndefined();
      expect(link ?? "").not.toContain("256750687790");
    }
  });
  it("shows one offer per seller and never gives one seller's price to another", () => {
    const source = (seller: string) => ({ seller, sourceUrl: `https://${seller}.example` });
    const offers = bookOffers({ price: 7000, sources: [source("cemo"), source("cemo"), source("winners")] });
    expect(offers.map(offer => [offer.seller.id, offer.price])).toEqual([["cemo", 7000], ["winners", null]]);
  });
  it("labels every browse item and filters by seller", () => {
    const page = JSON.parse(readFileSync("public/bookshop/catalogue-data/browse/all/1.json", "utf8")) as BookPage;
    for (const item of page.items) expect(findSeller(item.sellers?.[0])).toBeDefined();
    const book: BookSummary = { ...page.items[0]!, sellers: ["cemo", "winners"] };
    expect(matchesBook(book, { seller: "winners" })).toBe(true);
    expect(matchesBook(book, { seller: "pakwa" })).toBe(false);
  });
  const item = (id: string, title: string, rest: Partial<BookSummary> = {}): BookSummary => ({ id, slug: id, title, thumbnail: "", price: 5000, priceStatus: "priced", currency: "UGX", stockStatus: "IN_STOCK", classIds: [], departments: ["primary"], subject: "", legacy: false, sellers: ["winners", "pakwa"], ...rest });
  it("opens the offer the visitor picked and lists the other sellers separately", () => {
    const book = { price: 5000, sources: [{ seller: "winners", sourceUrl: "a" }, { seller: "pakwa", sourceUrl: "b" }] };
    expect(splitOffers(book).chosen?.seller.id).toBe("winners");
    const picked = splitOffers(book, "pakwa");
    expect(picked.chosen).toMatchObject({ seller: { id: "pakwa" }, price: null });
    expect(picked.others.map(offer => offer.seller.id)).toEqual(["winners"]);
  });
  it("never shows one seller's price as another's", () => {
    expect(pricedFor(item("a", "Atlas"), "pakwa").price).toBeNull();
    expect(pricedFor(item("a", "Atlas"), "winners").price).toBe(5000);
  });
  it("puts the seller's most similar items first and leaves out the one being viewed", () => {
    const shown = item("a", "Primary Mathematics Book 5");
    const items = [item("z", "Garden tools", { departments: ["more"] }), shown, item("b", "Primary Mathematics Book 6")];
    expect(similarFirst(shown, items).map(book => book.id)).toEqual(["b", "z"]);
  });
  it("only returns visitors to a Bookshop list", () => {
    expect(returnPath("/bookshop/shop/primary?page=3")).toBe("/bookshop/shop/primary?page=3");
    expect(returnPath("/bookshop/seller/pakwa")).toBe("/bookshop/seller/pakwa");
    for (const bad of ["https://evil.example", "//evil.example/bookshop/shop", "javascript:alert(1)", undefined]) expect(returnPath(bad)).toBe("/bookshop/shop");
  });
});
