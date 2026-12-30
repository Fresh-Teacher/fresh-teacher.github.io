import { describe, expect, it } from "vitest";
import { readerCovers, readerEnquiry } from "../../lib/bookshop/reader-covers";

describe("uploaded cover choices", () => {
  it("keeps the original Minions cover", () => {
    expect(readerCovers.find(book => book.slug === "minions")?.source).toBe("Minions_Coverpage.jpg");
  });
  it("keeps the original Ne Zha cover", () => {
    expect(readerCovers.find(book => book.slug === "ne-zha")?.source).toBe("Ne_Zha_Coverpage.jpg");
  });
  it("contains all 25 unique uploaded titles", () => {
    expect(readerCovers).toHaveLength(25);
    expect(new Set(readerCovers.map(book => book.slug)).size).toBe(25);
  });
  it("sends edition enquiries to the bookshop without inventing prices", () => {
    const url = new URL(readerEnquiry("Minions"));
    expect(url.pathname).toBe("/256750687790");
    expect(url.searchParams.get("text")).toContain("uploaded edition of Minions");
  });
});
