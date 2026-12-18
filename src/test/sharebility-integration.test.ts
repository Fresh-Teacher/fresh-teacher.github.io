import { readFileSync, readdirSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { integratePageDocuments, loadIntegratedDocuments, loadIntegratedDocument, searchIntegratedDocuments, type IntegratedDocument } from '@/lib/integrated-documents';
import { documentSlug } from '@/lib/document-metadata';
import { documentViewer } from '@/lib/document-viewer';
import { isVisibleDocument } from '@/lib/document-formats';
import { isLibraryDownloadLink, isPreviewProxyTarget } from '@/lib/test-document-proxy';
import { searchLibrary } from '@/lib/library-search';
import { fileSize } from '@/lib/file-sizes';
import { cloudflareDocumentUrl } from '@/lib/cloudflare-documents';

vi.mock('@tanstack/react-start/server', () => ({ getRequest: () => new Request('http://localhost:8080/') }));
vi.mock('@/lib/remote-catalog', async () => {
  const { default: MiniSearch } = await import('minisearch');
  return { fetchCatalogFile: async () => JSON.stringify(new MiniSearch({ fields: ['title', 'description'] }).toJSON()), remoteGlob: () => ({}) };
});
// Keep the original two-provider rollout isolated from later provider additions.
const catalogs = Object.fromEntries(readdirSync('src/data/integrated-documents').filter(file => /^(?:sharebility-)?(?:p[1-7]|s[1-6]|baby|middle|top|general)\.json$/.test(file)).map(file => [file, JSON.parse(readFileSync(`src/data/integrated-documents/${file}`, 'utf8')) as IntegratedDocument[]]));
const entries = Object.values(catalogs).flat();
const provider = Object.entries(catalogs).filter(([name]) => name.startsWith('sharebility-')).flatMap(([, items]) => items);
beforeAll(() => {
  vi.spyOn(globalThis, 'fetch').mockImplementation(async input => {
    const file = new URL(String(input), 'http://localhost:8080').pathname.split('/').pop() ?? '';
    return new Response(JSON.stringify(catalogs[file] ?? []));
  });
});
afterAll(() => vi.restoreAllMocks());

describe('Sharebility integration', () => {
  it('reads stored provider file sizes from Cloudflare with source fallback', async () => {
    const url = 'https://sharebility.b-cdn.net/metadata-check.pdf';
    await fileSize(url);
    expect(fetch).toHaveBeenCalledWith(cloudflareDocumentUrl(url), expect.objectContaining({ method: 'HEAD' }));
  });
  it('loads both providers without replacing the original Google overlays', async () => {
    expect(provider).toHaveLength(5863);
    expect(await loadIntegratedDocuments()).toHaveLength(4402 + 5863);
    expect(provider.every(entry => isVisibleDocument(entry.item))).toBe(true);
    expect(provider.every(entry => isPreviewProxyTarget(entry.item.pdfUrl))).toBe(true);
  });
  it('adds subject and mixed shelves while preserving existing records and deduplicating URLs', async () => {
    for (const path of ['PrimaryFourSSTPastPapers.html', 'SeniorFourBiologyLessonNotes.html', 'more/top']) {
      const additions = provider.filter(entry => entry.paths.includes(path));
      expect(additions.length).toBeGreaterThan(0);
      const original = { ...additions[0]!.item, title: 'Existing catalog title' };
      const merged = await integratePageDocuments(path, [original]);
      expect(merged[0]).toEqual(original);
      expect(new Set(merged.map(item => item.pdfUrl)).size).toBe(merged.length);
      for (const entry of additions) expect(merged.some(item => item.pdfUrl === entry.item.pdfUrl)).toBe(true);
    }
  });
  it('finds a new provider record in global search and resolves its originating shelf', async () => {
    const entry = provider.find(candidate => candidate.path === 'PrimaryFourSSTPastPapers.html' && candidate.item.title?.includes('JEROX'))!;
    expect(entry).toBeDefined();
    expect(searchIntegratedDocuments(entries, entry.item.title!)).toContainEqual(entry.item);
    const results = await searchLibrary(entry.item.title!, 1, 100);
    expect(results.items).toContainEqual(expect.objectContaining(entry.item));
    const detail = await loadIntegratedDocument(documentSlug(entry.item), entry.path);
    expect(detail?.item).toEqual(entry.item);
    expect(detail?.path).toBe(entry.path);
  });
  it.each(['https://sharebility.net/?wpdmdl=27312', 'https://sharebility.net/download/notes/?wpdmdl=123'])('shows and previews public download-manager records: %s', url => {
    expect(isLibraryDownloadLink(url)).toBe(true);
    expect(isVisibleDocument({ pdfUrl: url })).toBe(true);
    expect(isPreviewProxyTarget(url)).toBe(true);
    expect(documentViewer(url).kind).toBe('library');
  });
  it.each(['https://sharebility.net/?wpdmdl=bad', 'https://sharebility.net/admin?wpdmdl=123', 'https://sharebility.net.evil.test/?wpdmdl=123', 'https://user@sharebility.net/?wpdmdl=123', 'https://sharebility.net:444/?wpdmdl=123'])('does not broaden access to unsafe targets: %s', url => {
    expect(isLibraryDownloadLink(url)).toBe(false);
    expect(isVisibleDocument({ pdfUrl: url })).toBe(false);
    expect(isPreviewProxyTarget(url)).toBe(false);
  });
});