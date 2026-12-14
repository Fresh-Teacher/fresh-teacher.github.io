import { readFileSync, readdirSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { integratePageDocuments, loadIntegratedDocuments, loadIntegratedDocument, searchIntegratedDocuments, type IntegratedDocument } from '@/lib/integrated-documents';
import { documentSlug } from '@/lib/document-metadata';
import { documentViewer } from '@/lib/document-viewer';
import { documentExtension, isVisibleDocument } from '@/lib/document-formats';
import { documentResponseHeaders, isPreviewProxyTarget } from '@/lib/test-document-proxy';
import { searchLibrary } from '@/lib/library-search';
import { loadRepositoryDocuments } from '@/lib/repository-catalog';
import { findMoreDocumentsRepo } from '@/data/more-documents';

vi.mock('@tanstack/react-start/server', () => ({ getRequest: () => new Request('http://localhost:8080/') }));
vi.mock('@/lib/remote-catalog', async () => {
  const { default: MiniSearch } = await import('minisearch');
  return { fetchCatalogFile: async () => JSON.stringify(new MiniSearch({ fields: ['title', 'description'] }).toJSON()), remoteGlob: () => ({}) };
});
const catalogs = Object.fromEntries(readdirSync('src/data/integrated-documents').filter(file => /^(?:(?:asbat|sharebility)-)?(?:p[1-7]|s[1-6]|baby|middle|top|general)\.json$/.test(file)).map(file => [file, JSON.parse(readFileSync(`src/data/integrated-documents/${file}`, 'utf8')) as IntegratedDocument[]]));
const entries = Object.values(catalogs).flat();
const provider = Object.entries(catalogs).filter(([name]) => name.startsWith('asbat-')).flatMap(([, items]) => items);
let firstPage: Awaited<ReturnType<typeof searchLibrary>>;
beforeAll(() => {
  vi.spyOn(globalThis, 'fetch').mockImplementation(async input => {
    const file = new URL(String(input), 'http://localhost:8080').pathname.split('/').pop() ?? '';
    return new Response(JSON.stringify(catalogs[file] ?? []));
  });
});
afterAll(() => vi.restoreAllMocks());

describe('Asbat library integration', () => {
  it('discovers all Asbat entries alongside Google and Sharebility', async () => {
    expect(provider).toHaveLength(24778);
    expect(await loadIntegratedDocuments()).toHaveLength(4402 + 5863 + 24778);
    expect(provider.every(entry => isVisibleDocument(entry.item))).toBe(true);
    expect(provider.every(entry => isPreviewProxyTarget(entry.item.pdfUrl))).toBe(true);
  });
  it('merges subject and mixed shelves without replacing originals or duplicating URLs', async () => {
    for (const path of ['PrimaryFiveMTCPastPapers.html', 'SeniorFourBiologyLessonNotes.html', 'more/p4-past-papers', 'more/top']) {
      const additions = provider.filter(entry => entry.paths.includes(path));
      expect(additions.length).toBeGreaterThan(0);
      const original = { ...additions[0]!.item, title: 'Existing catalog title' };
      const merged = await integratePageDocuments(path, [original]);
      expect(merged[0]).toEqual(original);
      expect(new Set(merged.map(item => item.pdfUrl)).size).toBe(merged.length);
      const urls = new Set(merged.map(item => item.pdfUrl));
      for (const entry of additions) expect(urls.has(entry.item.pdfUrl)).toBe(true);
    }
  });
  it('indexes Asbat titles with curriculum context', () => {
    const entry = provider.find(candidate => candidate.path === 'PrimaryFiveMTCPastPapers.html')!;
    expect(entry).toBeDefined();
    expect(searchIntegratedDocuments(entries, entry.item.title!)).toContainEqual(entry.item);
  });
  it('includes Asbat in global search and originating shelf detail lookup', async () => {
    const entry = provider.find(candidate => candidate.path === 'PrimaryFiveMTCPastPapers.html')!;
    const result = await searchLibrary(entry.item.title!, 1, 100);
    expect(result.items).toContainEqual(expect.objectContaining(entry.item));
    const detail = await loadIntegratedDocument(documentSlug(entry.item), entry.path);
    expect(detail?.item).toEqual(entry.item);
    expect(detail?.path).toBe(entry.path);
  });
  it('includes Asbat curriculum results before pagination', async () => {
    const page1 = await searchLibrary('Primary Five', 1, 12);
    expect(page1.total).toBeGreaterThan(12);
    expect(page1.items).toHaveLength(12);
    expect(page1.page).toBe(1);
    firstPage = page1;
  });
  it('returns a distinct second page of curriculum results', async () => {
    const page2 = await searchLibrary('Primary Five', 2, 12);
    expect(page2.total).toBe(firstPage.total);
    expect(page2.page).toBe(2);
    expect(page2.items).toHaveLength(12);
    const firstUrls = new Set(firstPage.items.map(item => item.pdfUrl));
    expect(page2.items.every(item => !firstUrls.has(item.pdfUrl))).toBe(true);
  });
  it('keeps general and tertiary fallback shelves reachable', async () => {
    for (const path of new Set(catalogs['asbat-general.json']!.map(entry => entry.path))) {
      expect(findMoreDocumentsRepo(path.slice(5))).not.toBeNull();
      const items = await loadRepositoryDocuments(path.slice(5));
      const urls = new Set(items.map(item => item.pdfUrl));
      for (const entry of provider.filter(candidate => candidate.path === path)) expect(urls.has(entry.item.pdfUrl)).toBe(true);
    }
  });
  it.each(['pdf', 'doc', 'docx', 'pptx', 'zip', 'rar'])('retains real %s format and same-origin access', ext => {
    const entry = provider.find(candidate => documentExtension(candidate.item.pdfUrl) === ext)!;
    expect(entry).toBeDefined();
    expect(isPreviewProxyTarget(entry.item.pdfUrl)).toBe(true);
    expect(documentViewer(entry.item.pdfUrl).kind).toBe(ext === 'pdf' ? 'pdf' : 'download');
    const headers = documentResponseHeaders(entry.item.pdfUrl, new Headers({ 'content-type': 'application/octet-stream' }));
    expect(headers.get('content-type')).not.toBe('application/octet-stream');
    expect(headers.get('content-disposition')).toContain(`.${ext}`);
  });
});