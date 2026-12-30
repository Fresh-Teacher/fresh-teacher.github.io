import { readFileSync, readdirSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { integratePageDocuments, loadIntegratedDocuments, loadIntegratedDocument, searchIntegratedDocuments, type IntegratedDocument } from '@/lib/integrated-documents';
import { documentSlug } from '@/lib/document-metadata';
import { findMoreDocumentsRepo } from '@/data/more-documents';
import { loadRepositoryDocuments } from '@/lib/repository-catalog';
import { searchLibrary } from '@/lib/library-search';

vi.mock('@tanstack/react-start/server', () => ({ getRequest: () => new Request('http://localhost:8080/') }));
vi.mock('@/lib/remote-catalog', async () => {
  const { default: MiniSearch } = await import('minisearch');
  return { fetchCatalogFile: async () => JSON.stringify(new MiniSearch({ fields: ['title', 'description'] }).toJSON()), remoteGlob: () => ({}) };
});
// Keep the original Google rollout regression isolated from later provider additions.
const catalogs = Object.fromEntries(readdirSync('src/data/integrated-documents').filter(file => /^(?:p[1-7]|s[1-6]|baby|middle|top|general)\.json$/.test(file)).map(file => [file, JSON.parse(readFileSync(`src/data/integrated-documents/${file}`, 'utf8')) as IntegratedDocument[]]));
const entries = Object.values(catalogs).flat();
beforeAll(() => {
  vi.spyOn(globalThis, 'fetch').mockImplementation(async input => {
    const file = new URL(String(input), 'http://localhost:8080').pathname.split('/').pop() ?? '';
    return new Response(JSON.stringify(catalogs[file] ?? []));
  });
});
afterAll(() => vi.restoreAllMocks());

describe('multi-class overlay discovery', () => {
  it('loads every audited document in a single request to the loader', async () => {
    expect(await loadIntegratedDocuments()).toHaveLength(4402);
  });
  it('merges primary and secondary subject shelves without replacing original items', async () => {
    for (const path of ['PrimaryFiveMTCPastPapers.html', 'SeniorTwoChemistryPastPapers.html', 'SeniorFourBiologyLessonNotes.html']) {
      const expected = entries.filter(entry => entry.paths.includes(path)).map(entry => entry.item);
      expect(expected.length).toBeGreaterThan(0);
      const original = { ...expected[0]!, title: 'Existing catalog record' };
      const merged = await integratePageDocuments(path, [original]);
      expect(merged[0]).toEqual(original);
      expect(new Set(merged.map(item => item.pdfUrl)).size).toBe(merged.length);
      expect(merged).toHaveLength(new Set(expected.map(item => item.pdfUrl)).size);
    }
  });
  it('indexes each class independently without labelling all documents Primary Four', () => {
    expect(searchIntegratedDocuments(entries, 'Primary Five')).toHaveLength(228);
    const secondaryResults = searchIntegratedDocuments(entries, 'Senior Two');
    for (const entry of catalogs['s2.json']!) expect(secondaryResults).toContainEqual(entry.item);
    // Three non-P4 source titles also explicitly mention Primary Four and remain searchable.
    expect(searchIntegratedDocuments(entries, 'Primary Four')).toHaveLength(177);
    const neutral = entries[0]!;
    const fixture = [{ ...neutral, class: 'S2', item: { ...neutral.item, title: 'Neutral paper', description: '', pdfUrl: 'https://example.com/neutral.pdf' } }];
    expect(searchIntegratedDocuments(fixture, 'Primary Four')).toEqual([]);
    expect(searchIntegratedDocuments(fixture, 'Senior Two')).toHaveLength(1);
  });
  it('includes all classes in global search before pagination', async () => {
    const result = await searchLibrary('Primary Five', 19, 12);
    expect(result.total).toBe(228);
    expect(result.items).toHaveLength(12);
    expect(result.page).toBe(19);
  });
  it('resolves secondary details and their originating shelf', async () => {
    const entry = entries.find(item => item.path === 'SeniorTwoChemistryPastPapers.html')!;
    const result = await loadIntegratedDocument(documentSlug(entry.item), entry.path);
    expect(result?.path).toBe(entry.path);
    expect(result?.category).toBe('Senior Two — Past Papers');
    expect(result?.related).toContainEqual(expect.objectContaining(entry.item));
  });
  it('makes every general and level fallback reachable with its original records', async () => {
    const paths = new Set(catalogs['general.json']!.map(entry => entry.path));
    for (const path of paths) {
      const repo = path.slice(5);
      expect(findMoreDocumentsRepo(repo)).not.toBeNull();
      const items = await loadRepositoryDocuments(repo);
      expect(items.length).toBeGreaterThan(0);
      expect(items).toEqual(await integratePageDocuments(path, []));
    }
    await expect(loadRepositoryDocuments('unlisted-private-repo')).rejects.toThrow('Repository not in catalog');
  });
});
