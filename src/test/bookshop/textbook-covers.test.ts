import { describe, expect, it } from "vitest";
import { textbookCoverRows, textbookAtlas } from "../../lib/bookshop/textbook-covers";
import { rewriteMedia } from "../../../scripts/build_standalone.mjs";

describe("portable textbook thumbnails", () => {
  it("keeps both reference rows and all 42 unique covers", () => {
    expect(textbookCoverRows.map(row => row.length)).toEqual([22, 22]);
    expect(new Set(textbookCoverRows.flat().map(cover => cover.url)).size).toBe(42);
  });

  it("uses public original artwork rather than a foreign project's asset proxy", () => {
    for (const asset of textbookCoverRows.flat()) {
      expect(new URL(asset.url).hostname).toBe("static.wixstatic.com");
      expect(asset.url).not.toContain("/__l5e/");
    }
    expect(textbookAtlas.url).toBe("https://www.winnersbookshop.com/books.webp");
    expect(textbookAtlas.size).toBeGreaterThan(0);
  });

  it("keeps public artwork addresses portable in standalone exports", () => {
    for (const asset of [...textbookCoverRows.flat(), textbookAtlas]) {
      expect(rewriteMedia(JSON.stringify({ url: asset.url }), new Map()))
        .toBe(JSON.stringify({ url: asset.url }));
    }
  });
});