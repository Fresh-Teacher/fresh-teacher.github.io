import { readFileSync } from 'node:fs';
import { beforeAll, afterAll, describe, expect, it, vi } from 'vitest';
import { integratePageDocuments, loadIntegratedDocument, mergeDocumentItems, searchIntegratedDocuments, type IntegratedDocument } from '@/lib/integrated-documents';
import { documentSlug } from '@/lib/document-metadata';
import { searchLibrary } from '@/lib/library-search';

vi.mock('@tanstack/react-start/server', () => ({ getRequest: () => new Request('http://localhost:8080/') }));
vi.mock('@/lib/remote-catalog', async () => {
  const { default: MiniSearch } = await import('minisearch');
  return { fetchCatalogFile: async () => JSON.stringify(new MiniSearch({ fields: ['title', 'description'] }).toJSON()), remoteGlob: () => ({}) };
});

const entries = JSON.parse(readFileSync('src/data/integrated-documents/p4.json', 'utf8')) as IntegratedDocument[];
beforeAll(() => {
  vi.spyOn(globalThis, 'fetch').mockImplementation(async input => new Response(JSON.stringify(String(input).includes('/p4.json') ? entries : [])));
});
afterAll(() => vi.restoreAllMocks());

describe('reviewed P4 integration rules', () => {
  it('keeps all 174 Google documents with unique URLs', () => {
    expect(entries).toHaveLength(174);
    expect(new Set(entries.map(entry => entry.item.pdfUrl)).size).toBe(174);
  });
  it('places clear past papers in their subject shelf', () => {
    const science = entries.filter(entry => entry.resourceType === 'Past Papers' && entry.subject === 'Science');
    expect(science.length).toBeGreaterThan(0);
    expect(science.every(entry => entry.path === 'PrimaryFourSciencePastPapers.html')).toBe(true);
  });
  it('keeps all 43 unspecified resource types in mixed P4 documents', () => {
    const mixed = entries.filter(entry => entry.resourceType === null);
    expect(mixed).toHaveLength(43);
    expect(mixed.every(entry => entry.path === 'more/p4')).toBe(true);
  });
  it('keeps unclear past papers and the conflicting S4 Biology title in mixed past papers', () => {
    expect(entries.filter(entry => entry.path === 'more/p4-past-papers')).toHaveLength(10);
    expect(entries.find(entry => entry.item.title === 'S4 Biology Revision Questions')?.path).toBe('more/p4-past-papers');
  });
  it('puts all 19 holiday packages in the P4 holiday shelf', () => {
    const packages = entries.filter(entry => entry.resourceType === 'Holiday Packages');
    expect(packages).toHaveLength(19);
    expect(packages.every(entry => entry.path === 'more/packages-p4')).toBe(true);
  });
  it('includes all 20 notes and 92 papers in their aggregate listings', () => {
    expect(entries.filter(entry => entry.paths.includes('PrimaryFourLessonNotes.html'))).toHaveLength(20);
    expect(entries.filter(entry => entry.paths.includes('PrimaryFourAllLessonNotes.html'))).toHaveLength(20);
    expect(entries.filter(entry => entry.paths.includes('PrimaryFourClassPastPapers.html'))).toHaveLength(92);
  });
  it('merges existing documents without duplicating or replacing them', () => {
    const first = entries[0]!.item;
    const existing = { ...first, title: 'Existing title retained' };
    expect(mergeDocumentItems([existing], [first, first])).toEqual([existing]);
  });
  it('finds mixed documents by class and title in global search', () => {
    const match = entries.find(entry => entry.path === 'more/p4')!;
    expect(searchIntegratedDocuments(entries, `P4 ${match.item.title}`)).toContain(match.item);
    expect(searchIntegratedDocuments(entries, 'Primary Four')).toHaveLength(174);
  });
  it('loads the mixed shelf with original items and no duplicate URL', async () => {
    const mixed = entries.filter(entry => entry.path === 'more/p4');
    const first = mixed[0]!.item;
    const items = await integratePageDocuments('more/p4', [first]);
    expect(items).toHaveLength(43);
    expect(items).toContainEqual(first);
    expect(await integratePageDocuments('PrimaryFiveMTCPastPapers.html', [first])).toEqual([first]);
  });
  it('opens pilot details from search and respects the actual originating shelf', async () => {
    const entry = entries.find(entry => entry.path === 'PrimaryFourSciencePastPapers.html')!;
    const slug = documentSlug(entry.item);
    expect((await loadIntegratedDocument(slug, '/search'))?.path).toBe(entry.path);
    expect((await loadIntegratedDocument(slug, 'PrimaryFourClassPastPapers.html'))?.path).toBe('PrimaryFourClassPastPapers.html');
    expect((await loadIntegratedDocument(slug))?.related).toContainEqual({ ...entry.item, libraryBatch: 1 });
  });
  it('includes pilot results in global search before pagination', async () => {
    const result = await searchLibrary('Primary Four', 15, 12);
    expect(result.total).toBe(174);
    expect(result.page).toBe(15);
    expect(result.items).toHaveLength(6);
    const mixed = await searchLibrary('P4 Materials');
    expect(mixed.items.some(item => item.title === 'P4 Materials')).toBe(true);
  });
});