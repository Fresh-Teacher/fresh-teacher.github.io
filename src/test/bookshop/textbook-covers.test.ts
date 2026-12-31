import { describe, expect, it } from "vitest";
import { textbookCoverRows, textbookAtlas } from "../../lib/bookshop/textbook-covers";
import { rewriteMedia } from "../../../scripts/build_standalone.mjs";

describe("portable textbook thumbnails", () => {
  it("keeps both reference rows and all 42 unique covers", () => {
    expect(textbookCoverRows.map(row => row.length)).toEqual([22, 22]);
    expect(new Set(textbookCoverRows.flat().map(cover => cover.url)).size).toBe(42);
  });

  it("keeps thumbnail pointers and the recovered public atlas address", () => {
    const assets = textbookCoverRows.flat();
    for (const asset of assets) {
      expect(asset.project_id).toBeTruthy();
      expect(asset.url.startsWith("/__l5e/assets-v1/")).toBe(true);
      expect(asset.size).toBeGreaterThan(0);
    }
    expect(textbookAtlas.url).toBe("https://freshteachers.technology/__l5e/assets-v1/d2ca0008-5fc2-4bed-80fa-844c993f3231/textbook-animation.webp");
  });

  it("allows standalone exports to replace every asset address with a local copy", () => {
    for (const asset of textbookCoverRows.flat()) {
      const local = `/local-media/${asset.asset_id}/${asset.original_filename}`;
      expect(rewriteMedia(JSON.stringify({ url: asset.url }), new Map([[asset.url, local]])))
        .toBe(JSON.stringify({ url: local }));
    }
    expect(rewriteMedia(JSON.stringify(textbookAtlas), new Map())).toBe(JSON.stringify(textbookAtlas));
  });
});