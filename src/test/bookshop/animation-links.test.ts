import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { readerCovers } from "../../lib/bookshop/reader-covers";
import { githubPagesPaths } from "../../../scripts/github-pages-config";

describe("animation book destinations", () => {
  it("resolves every animated textbook to its existing detail record", () => {
    const wall = readFileSync("public/bookshop/animations/winners-wall.js", "utf8");
    const ids = [...wall.matchAll(/\[`([^`]+)`,`/g)].map(match => match[1]!);
    expect(ids).toHaveLength(40);
    for (const id of ids) {
      const prefix = createHash("sha256").update(id).digest("hex").slice(0, 3);
      const lookup = JSON.parse(readFileSync(`public/bookshop/catalogue-data/lookup/${prefix}.json`, "utf8")) as Record<string, [string, string]>;
      const location = lookup[id];
      expect(location, id).toBeDefined();
      if (!location) throw new Error(`Missing book: ${id}`);
      const books = JSON.parse(readFileSync(`public/bookshop/catalogue-data/books/${location[0]}.json`, "utf8")) as Record<string, { slug: string }>;
      expect(books[location[1]]?.slug, id).toBe(id);
    }
  });

  it("exports a details address for every uploaded Reader", () => {
    const paths = githubPagesPaths();
    for (const book of readerCovers) expect(paths).toContain(`/bookshop/readers/${book.slug}`);
  });
});