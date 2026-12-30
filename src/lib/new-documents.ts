import type { ResourceRecord } from './resources';
import { createIsomorphicFn } from '@tanstack/react-start';
import { getRequest } from '@tanstack/react-start/server';
import categories from '@/data/new-documents/index.json';
import { isVisibleDocument } from './document-formats';
import { isLibraryDownloadLink } from './test-document-proxy';
import { youtubeLesson } from './youtube-links';
import { betaSiteOf, findBetaSite } from './beta-sites';

// Beta collection kept apart from the main catalog so it can be tested before integration.
export type NewDocumentsCategory = { key: string; label: string; count: number };
export const NEW_DOCUMENT_CATEGORIES: NewDocumentsCategory[] = categories;
// Emit catalogs as static files, not JavaScript modules in the server package.
// no-inline also keeps small categories out of data URLs.
const files = import.meta.glob<string>(['../data/new-documents/*.json', '!../data/new-documents/index.json'], { query: '?url&no-inline', import: 'default', eager: true });
const fetchCategory = createIsomorphicFn()
  .server((path: string) => {
    const request = getRequest();
    const headers = new Headers({ accept: 'application/json' });
    for (const name of ['cookie', 'authorization']) {
      const value = request.headers.get(name);
      if (value) headers.set(name, value);
    }
    return fetch(new URL(path, request.url), { headers, redirect: 'manual' });
  })
  .client((path: string) => fetch(path));

// A key is either a whole category ("p1-notes") or one site's share of it ("asbat--p1-notes").
function splitKey(key: string) {
  const [first, second] = key.split('--');
  const site = second === undefined ? undefined : findBetaSite(first ?? '');
  return { site, category: second === undefined ? key : second, valid: second === undefined || !!site };
}

export function findNewDocumentsCategory(key: string): NewDocumentsCategory | undefined {
  const parts = splitKey(key);
  const category = parts.valid ? NEW_DOCUMENT_CATEGORIES.find(entry => entry.key === parts.category) : undefined;
  if (!category || !parts.site) return category;
  return { ...category, key, label: category.label };
}

export async function loadNewDocuments(key: string) {
  const { site, category, valid } = splitKey(key);
  const url = valid ? files[`../data/new-documents/${category}.json`] : undefined;
  if (!url) return null;
  const response = await fetchCategory(url);
  if (!response.ok) throw new Error('Document catalog unavailable');
  const rows = await response.json() as ResourceRecord[];
  const visible = rows.filter(item => isVisibleDocument(item) || isLibraryDownloadLink(item.pdfUrl) || youtubeLesson(item.pdfUrl));
  return site ? visible.filter(item => betaSiteOf(item.pdfUrl).id === site.id) : visible;
}
