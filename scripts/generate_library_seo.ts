import { mkdir, writeFile } from 'node:fs/promises';
import { documentSlug } from '../src/lib/document-metadata';
import { isDocumentFile, BROKEN_THUMB_URL } from '../src/lib/document-formats';
import type { ResourceRecord } from '../src/lib/resources';
import { CATALOG_REPO_RAW } from '../src/lib/remote-catalog';

const MAX_DOCUMENT_PAGES = 12000;
type Entry = { id: string; kind: string; path: string; data: string };
async function read<T>(path: string): Promise<T> {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await fetch(`${CATALOG_REPO_RAW}/src/data/catalog/${path}`, { signal: AbortSignal.timeout(30000) });
      if (!response.ok) throw new Error(`Catalog ${path}: ${response.status}`);
      return await response.json() as T;
    } catch (error) { if (attempt === 2) throw error; }
  }
  throw new Error('Catalog unavailable');
}
async function parallel<T>(keys: string[], load: (key: string) => Promise<T>) {
  const results = new Map<string, T>();
  const queue = [...keys];
  await Promise.all(Array.from({ length: 8 }, async () => {
    for (let key = queue.pop(); key !== undefined; key = queue.pop()) results.set(key, await load(key));
  }));
  return results;
}
const keys = Array.from({ length: 256 }, (_, n) => n.toString(16).padStart(2, '0'));
const indices = await parallel(keys, key => read<Record<string, Entry>>(`document-index/${key}.json`));
const entries = [...indices.values()].flatMap(index => Object.values(index));
const shards = await parallel([...new Set(entries.map(entry => entry.id.slice(0, 2)))], key => read<Record<string, ResourceRecord>>(`documents/${key}.json`));
const paths = [...new Set(entries.sort((a, b) => (a.kind === 'resources' ? 0 : 1) - (b.kind === 'resources' ? 0 : 1) || a.id.localeCompare(b.id)).flatMap(entry => {
  const item = shards.get(entry.id.slice(0, 2))?.[entry.id];
  return item && isDocumentFile(item.pdfUrl) && item.thumbUrl !== BROKEN_THUMB_URL ? [`/doc/${documentSlug(item)}`] : [];
}))];
await mkdir('src/data/seo', { recursive: true });
await writeFile('src/data/seo/document-paths.json', JSON.stringify(paths.slice(0, MAX_DOCUMENT_PAGES)) + '\n');
console.log(`Selected ${Math.min(paths.length, MAX_DOCUMENT_PAGES)} of ${paths.length} document pages; cap ${MAX_DOCUMENT_PAGES}. Original download URLs remain unchanged.`);