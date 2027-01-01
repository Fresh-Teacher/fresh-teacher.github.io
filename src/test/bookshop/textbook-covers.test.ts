import { describe, expect, it } from "vitest";
import { textbookCoverRows, textbookAtlas } from "../../lib/bookshop/textbook-covers";
import { rewriteMedia } from "../../../scripts/build_standalone.mjs";
import textbookAtlasAsset from "../../../public/bookshop/books.webp.asset.json";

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
  });

  it("uses the app-owned atlas for the animation instead of cross-origin artwork", () => {
    expect(textbookAtlas).toEqual(textbookAtlasAsset);
    expect(textbookAtlas.url).toMatch(/^\/__l5e\/assets-v1\//);
    expect(textbookAtlas.size).toBeGreaterThan(0);
  });

  it("keeps public artwork addresses portable in standalone exports", () => {
    for (const asset of textbookCoverRows.flat()) {
      expect(rewriteMedia(JSON.stringify({ url: asset.url }), new Map()))
        .toBe(JSON.stringify({ url: asset.url }));
    }
  });

  it("rewrites the owned animation atlas to its exported local file", () => {
    const exportedPath = "/site-assets/books.webp";
    expect(rewriteMedia(JSON.stringify({ url: textbookAtlas.url }), new Map([[textbookAtlas.url, exportedPath]])))
      .toBe(JSON.stringify({ url: exportedPath }));
  });
});