import { readFileSync, readdirSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { integratePageDocuments, loadIntegratedDocuments, loadIntegratedDocument, type IntegratedDocument } from '@/lib/integrated-documents';
import { documentSlug } from '@/lib/document-metadata';
import { documentExtension, isVisibleDocument } from '@/lib/document-formats';
import { isPreviewProxyTarget } from '@/lib/test-document-proxy';
import { searchLibrary } from '@/lib/library-search';
import { loadRepositoryDocuments } from '@/lib/repository-catalog';
import { findMoreDocumentsRepo } from '@/data/more-documents';

// Full-catalog search rebuilds its index; allow time for the real 59k-record dataset.
vi.setConfig({ testTimeout: 60_000 });
vi.mock('@tanstack/react-start/server', () => ({ getRequest: () => new Request('http://localhost:8080/') }));
vi.mock('@/lib/remote-catalog', async () => {
  const { default: MiniSearch } = await import('minisearch');
  return { fetchCatalogFile: async () => JSON.stringify(new MiniSearch({ fields: ['title', 'description'] }).toJSON()), remoteGlob: () => ({}) };
});
const catalogs = Object.fromEntries(readdirSync('src/data/integrated-documents').filter(file => file.endsWith('.json')).map(file => [file, JSON.parse(readFileSync(`src/data/integrated-documents/${file}`, 'utf8')) as IntegratedDocument[]]));
const counts = { tutorview: 11615, exoticnotes: 5583, teacherac: 3748, mukalele: 3684 };
beforeAll(() => {
  vi.spyOn(globalThis, 'fetch').mockImplementation(async input => {
    const file = new URL(String(input), 'http://localhost:8080').pathname.split('/').pop() ?? '';
    return new Response(JSON.stringify(catalogs[file] ?? []));
  });
});
afterAll(() => vi.restoreAllMocks());

describe('Remaining Beta providers in the permanent library', () => {
  it.each(Object.entries(counts))('discovers every %s overlay with real formats and allowed file access', async (name, count) => {
    const entries = Object.entries(catalogs).filter(([file]) => file.startsWith(`${name}-`)).flatMap(([, rows]) => rows);
    expect(entries).toHaveLength(count);
    expect(new Set(entries.map(row => row.item.pdfUrl)).size).toBe(count);
    expect(entries.every(row => isVisibleDocument(row.item) && isPreviewProxyTarget(row.item.pdfUrl) && !!documentExtension(row.item.pdfUrl))).toBe(true);
    const loaded = await loadIntegratedDocuments();
    const providerUrls = new Set(entries.map(entry => entry.item.pdfUrl));
    expect(loaded.filter(row => providerUrls.has(row.item.pdfUrl))).toHaveLength(count);
  });
  it.each(Object.keys(counts))('preserves originals and finds %s through shelf, search, and source-aware detail lookup', async name => {
    const entry = Object.entries(catalogs).filter(([file]) => file.startsWith(`${name}-`)).flatMap(([, rows]) => rows)[0]!;
    const original = { ...entry.item, title: 'Original hosted title' };
    const merged = await integratePageDocuments(entry.path, [original]);
    expect(merged[0]).toEqual(original);
    expect(new Set(merged.map(item => item.pdfUrl)).size).toBe(merged.length);
    const results = await searchLibrary(entry.item.title!, 1, 100);
    expect(results.items).toContainEqual({ ...entry.item, libraryBatch: 1 });
    for (const path of entry.paths) {
      const detail = await loadIntegratedDocument(documentSlug(entry.item), path);
      expect(detail?.item).toEqual(entry.item);
      expect(detail?.path).toBe(path);
    }
  });
  it.each(Object.keys(counts))('keeps %s fallback repositories reachable', async name => {
    const entries = catalogs[`${name}-general.json`]!;
    expect(entries.length).toBeGreaterThan(0);
    for (const path of new Set(entries.map(row => row.path))) {
      expect(findMoreDocumentsRepo(path.slice(5))).not.toBeNull();
      const items = await loadRepositoryDocuments(path.slice(5));
      const urls = new Set(items.map(item => item.pdfUrl));
      expect(entries.filter(row => row.path === path).every(row => urls.has(row.item.pdfUrl))).toBe(true);
    }
  });
  it.each(Object.keys(counts))('paginates %s results without omissions or repeated URLs', async name => {
    const entry = Object.entries(catalogs).filter(([file]) => file.startsWith(`${name}-`)).flatMap(([, rows]) => rows).find(row => row.class === 'P7' || row.class === 'O-Level' || row.class === 'A-Level')!;
    const query = entry.class;
    const first = await searchLibrary(query, 1, 12);
    const second = await searchLibrary(query, 2, 12);
    expect(first.total).toBeGreaterThan(12);
    expect(first.items).toHaveLength(12);
    expect(second.items).toHaveLength(12);
    expect(second.page).toBe(2);
    expect(second.total).toBe(first.total);
    const urls = new Set(first.items.map(item => item.pdfUrl));
    expect(second.items.every(item => !urls.has(item.pdfUrl))).toBe(true);
  });
});
