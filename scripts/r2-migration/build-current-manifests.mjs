// Refresh upload lists from the synced application's catalogs, never from a different app checkout.
import { readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildPdfThumbnailManifest } from './build-pdf-thumbnail-manifest.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const folder = path.join(root, 'src/data/integrated-documents');
const entries = [];
for (const name of (await readdir(folder)).filter(name => name.endsWith('.json')).sort()) {
  const catalog = JSON.parse(await readFile(path.join(folder, name), 'utf8'));
  if (!Array.isArray(catalog)) throw new Error(`Invalid catalog: ${name}`);
  entries.push(...catalog);
}
const previous = JSON.parse(await readFile(path.join(here, 'manifests/documents.json'), 'utf8'));
previous.urls = [...new Set([...previous.urls, ...entries.map(entry => entry.item?.pdfUrl).filter(Boolean)])];
previous.about = 'External library documents, including the current synced application catalogs and Exodus Publishers.';
const exodusEntries = JSON.parse(await readFile(path.join(folder, 'exodus.json'), 'utf8'));
const exodus = {
  section: 'exodus', kind: 'document', keyPrefix: 'docs/',
  urls: [...new Set(exodusEntries.map(entry => entry.item.pdfUrl))],
};
const thumbnails = buildPdfThumbnailManifest(entries, process.env.GITHUB_SHA || '');
for (const [name, manifest] of Object.entries({ documents: previous, exodus, 'pdf-thumbnails': thumbnails })) {
  await writeFile(path.join(here, 'manifests', `${name}.json`), `${JSON.stringify(manifest, null, 1)}\n`);
}
console.log(`Prepared ${previous.urls.length} documents, ${exodus.urls.length} Exodus documents and ${thumbnails.total} PDF covers.`);