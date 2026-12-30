import { describe, expect, it } from "vitest";
import { textbookCoverRows, textbookAtlas } from "../../lib/bookshop/textbook-covers";
import { rewriteMedia } from "../../../scripts/build_standalone.mjs";

describe("portable textbook thumbnails", () => {
  it("keeps both reference rows and all 42 unique covers", () => {
    expect(textbookCoverRows.map(row => row.length)).toEqual([22, 22]);
    expect(new Set(textbookCoverRows.flat().map(cover => cover.url)).size).toBe(42);
  });

  it("owns the covers and atlas in this project rather than hotlinking the source", () => {
    const assets = [...textbookCoverRows.flat(), textbookAtlas];
    for (const asset of assets) {
      expect(asset.project_id).toBe("638e04c9-4dc0-4810-824a-f0e63d52fe0e");
      expect(asset.url.startsWith("/__l5e/assets-v1/")).toBe(true);
      expect(asset.size).toBeGreaterThan(0);
    }
  });

  it("allows standalone exports to replace every asset address with a local copy", () => {
    for (const asset of [...textbookCoverRows.flat(), textbookAtlas]) {
      const local = `/local-media/${asset.asset_id}/${asset.original_filename}`;
      expect(rewriteMedia(JSON.stringify({ url: asset.url }), new Map([[asset.url, local]])))
        .toBe(JSON.stringify({ url: local }));
    }
  });
});