// Regenerates src/data/freshflix/catalog-summary.json, the small VJ/count summary the
// browser uses for category menus. Run after changing luganda-movies.json:
//   bun scripts/build_catalog_summary.ts
import { writeFileSync } from "node:fs";
import { buildCatalogSummary } from "../src/lib/freshflix/luganda-movies";

writeFileSync("src/data/freshflix/catalog-summary.json", `${JSON.stringify(buildCatalogSummary(), null, 2)}\n`);

// Import after writing so the category definitions read the updated summary.
const { getAllCategories } = await import("../src/lib/freshflix/categories");
writeFileSync("src/data/freshflix/category-slugs.json", `${JSON.stringify(getAllCategories().map(({ slug }) => slug), null, 2)}\n`);
