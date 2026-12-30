import { createIsomorphicFn } from '@tanstack/react-start';
import { getRequest } from '@tanstack/react-start/server';
import type { ResourceRecord } from './resources';
import { documentSlug } from './document-metadata';
import { searchDocuments } from './document-search';

export type IntegratedDocument = {
  item: ResourceRecord;
  path: string;
  paths: string[];
  class: string;
  resourceType: string | null;
  subject: string | null;
};

// Emit the reviewed overlay as a static asset, never as records in the route bundle.
const assets = import.meta.glob<string>('../data/integrated-documents/*.json', { query: '?url&no-inline', import: 'default', eager: true });
const readAsset = createIsomorphicFn()
  .server((path: string) => fetch(new URL(path, getRequest().url)))
  .client((path: string) => fetch(path));

export async function loadIntegratedDocuments(): Promise<IntegratedDocument[]> {
  const paths = Object.entries(assets).sort(([a], [b]) => a.localeCompare(b));
  if (!paths.length) throw new Error('Integration catalogs missing');
  const catalogs = await Promise.all(paths.map(async ([name, path]) => {
    const response = await readAsset(path);
    if (!response.ok) throw new Error(`Integration catalog unavailable: ${name}`);
    return await response.json() as IntegratedDocument[];
  }));
  return catalogs.flat();
}

const classWords = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'];
export function integratedClassLabel(name: string) {
  const match = /^([PS])([1-7])$/.exec(name);
  const word = match ? classWords[Number(match[2]) - 1] : undefined;
  return word ? `${match?.[1] === 'P' ? 'Primary' : 'Senior'} ${word}` : name;
}

export function mergeDocumentItems(existing: ResourceRecord[], additions: ResourceRecord[]) {
  const seen = new Set(existing.map(item => item.pdfUrl));
  return [...existing, ...additions.filter(item => {
    if (seen.has(item.pdfUrl)) return false;
    seen.add(item.pdfUrl);
    return true;
  }).map(item => ({ ...item, libraryBatch: item.libraryBatch ?? 1 }))];
}

export async function integratePageDocuments(path: string, existing: ResourceRecord[]) {
  if (!/^(?:Primary|Senior|Baby|Middle|Top|more\/)/.test(path)) return existing;
  const entries = await loadIntegratedDocuments();
  return mergeDocumentItems(existing, entries.filter(entry => entry.paths.includes(path)).map(entry => entry.item));
}

export function searchIntegratedDocuments(entries: IntegratedDocument[], query: string) {
  // Index hierarchy explicitly, including mixed shelves, without changing source copy.
  const searchable = entries.map(entry => ({ ...entry.item, description: `${entry.item.description} ${entry.class} ${integratedClassLabel(entry.class)} ${entry.resourceType ?? ''} ${entry.subject ?? ''}` }));
  const byUrl = new Map(entries.map(entry => [entry.item.pdfUrl, entry.item]));
  return searchDocuments(searchable, query).map(item => byUrl.get(item.pdfUrl) ?? item);
}

export async function loadIntegratedDocument(slug: string, source?: string) {
  const entries = await loadIntegratedDocuments();
  const entry = entries.find(candidate => documentSlug(candidate.item) === slug);
  if (!entry) return null;
  const path = source && entry.paths.includes(source) ? source : entry.path;
  return { item: entry.item, path, category: `${integratedClassLabel(entry.class)} — ${entry.resourceType ?? 'Mixed Documents'}`, related: mergeDocumentItems([], entries.filter(candidate => candidate.paths.includes(path)).map(candidate => candidate.item)), slug };
}