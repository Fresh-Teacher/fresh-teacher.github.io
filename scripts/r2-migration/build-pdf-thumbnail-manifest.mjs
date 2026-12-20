// Builds the committed PDF cover list from a local checkout of the live catalogue.
// Usage: node build-pdf-thumbnail-manifest.mjs /path/to/fresh-teacher.github.io [commit]
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { keyForUrl } from "./migrate-images.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
export const DOCUMENTS_PUBLIC_BASE = "https://pub-4ab2914c29a241a28534647438d7d180.r2.dev";
export const THUMBNAILS_PUBLIC_BASE = "https://pub-7b75faf17883423fb426cb533f205a42.r2.dev";

const CLASS_SLUGS = new Map([
  ["Baby Class", "baby"],
  ["Middle Class", "middle"],
  ["Top Class", "top"],
  ["Nursery", "nursery"],
  ["Primary", "primary-general"],
  ["O-Level", "olevel-general"],
  ["A-Level", "alevel-general"],
  ["Tertiary", "tertiary"],
  ["General Resources", "general"],
  ...Array.from({ length: 7 }, (_, index) => [`P${index + 1}`, `p${index + 1}`]),
  ...Array.from({ length: 6 }, (_, index) => [`S${index + 1}`, `s${index + 1}`]),
]);

export function classSlug(name) {
  const slug = CLASS_SLUGS.get(name);
  if (!slug) throw new Error(`Unknown integrated catalogue class: ${name}`);
  return slug;
}

/** One integrated PDF, or null for existing covers, Office files and Google viewer links. */
export function pdfThumbnailItem(entry) {
  const source = entry?.item?.pdfUrl;
  if (typeof source !== "string" || entry.item.thumbUrl) return null;
  const documentKey = keyForUrl("docs/", source, "document");
  if (!documentKey.endsWith(".pdf")) return null;
  const hash = documentKey.slice("docs/".length, -".pdf".length);
  return {
    key: `thumbs/${hash}.webp`,
    source: `${DOCUMENTS_PUBLIC_BASE}/${documentKey}`,
    class: classSlug(entry.class),
  };
}

export function buildPdfThumbnailManifest(entries, catalogCommit = "") {
  const seen = new Set();
  const items = entries
    .map(pdfThumbnailItem)
    .filter((item) => item && !seen.has(item.key) && seen.add(item.key))
    .sort((a, b) => a.key.localeCompare(b.key));
  const classCounts = {};
  for (const item of items) classCounts[item.class] = (classCounts[item.class] || 0) + 1;

  return {
    section: "pdf-thumbnails",
    about:
      "First-page WebP covers for integrated library PDFs without a pre-baked thumbnail. Keys use the same source-address hash as the document migration; sources are public fresh-documents objects.",
    kind: "pdf-thumbnail",
    catalogue: {
      repository: "Fresh-Teacher/remix-of-class-compass-library-69",
      folder: "src/data/integrated-documents",
      ...(catalogCommit ? { commit: catalogCommit } : {}),
    },
    documentsPublicBase: DOCUMENTS_PUBLIC_BASE,
    thumbnailsPublicBase: THUMBNAILS_PUBLIC_BASE,
    keyPrefix: "thumbs/",
    total: items.length,
    classCounts: Object.fromEntries(Object.entries(classCounts).sort(([a], [b]) => a.localeCompare(b))),
    items,
  };
}

async function main() {
  const checkout = process.argv[2];
  const commit = process.argv[3] || "";
  if (!checkout) {
    throw new Error(
      "Pass the live catalogue checkout, for example: node build-pdf-thumbnail-manifest.mjs /tmp/fresh-teacher.github.io 8ab1b44",
    );
  }
  const folder = path.join(checkout, "src/data/integrated-documents");
  const files = (await readdir(folder)).filter((name) => name.endsWith(".json")).sort();
  const entries = [];
  for (const name of files) {
    const catalog = JSON.parse(await readFile(path.join(folder, name), "utf8"));
    if (!Array.isArray(catalog)) throw new Error(`${name} is not an integrated catalogue list.`);
    entries.push(...catalog);
  }
  const manifest = buildPdfThumbnailManifest(entries, commit);
  const destination = path.join(here, "manifests", "pdf-thumbnails.json");
  await writeFile(destination, `${JSON.stringify(manifest, null, 1)}\n`);
  console.log(`Wrote ${manifest.total} PDF covers from ${files.length} catalogue files to ${destination}`);
  console.log(JSON.stringify(manifest.classCounts, null, 2));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
