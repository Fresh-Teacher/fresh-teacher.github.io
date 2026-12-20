import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { keyForUrl } from './migrate-images.mjs';
import { pdfThumbnailItem } from './build-pdf-thumbnail-manifest.mjs';

const json = async relative => JSON.parse(await readFile(new URL(relative, import.meta.url), 'utf8'));

test('all 329 current Exodus PDFs have upload entries and matching stored cover keys', async () => {
  const catalog = await json('../../src/data/integrated-documents/exodus.json');
  const documents = await json('./manifests/documents.json');
  const exodus = await json('./manifests/exodus.json');
  const covers = await json('./manifests/pdf-thumbnails.json');
  assert.equal(catalog.length, 329);
  assert.equal(exodus.urls.length, 329);
  const byKey = new Map(covers.items.map(item => [item.key, item]));
  for (const entry of catalog) {
    const source = entry.item.pdfUrl;
    assert.ok(documents.urls.includes(source), `Missing general upload entry: ${source}`);
    assert.ok(exodus.urls.includes(source), `Missing Exodus entry: ${source}`);
    const expected = pdfThumbnailItem(entry);
    assert.ok(expected);
    assert.deepEqual(byKey.get(expected.key), expected);
    assert.equal(expected.source, `https://pub-4ab2914c29a241a28534647438d7d180.r2.dev/${keyForUrl('docs/', source, 'document')}`);
  }
});

test('document and cover manifests contain unique objects and accurate totals', async () => {
  const documents = await json('./manifests/documents.json');
  const covers = await json('./manifests/pdf-thumbnails.json');
  assert.equal(new Set(documents.urls).size, documents.urls.length);
  assert.equal(new Set(covers.items.map(item => item.key)).size, covers.items.length);
  assert.equal(covers.total, covers.items.length);
  assert.equal(Object.values(covers.classCounts).reduce((sum, count) => sum + count, 0), covers.total);
  assert.equal(covers.catalogue.repository, 'Fresh-Teacher/remix-of-class-compass-library-69');
});