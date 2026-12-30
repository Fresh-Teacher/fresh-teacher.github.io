import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { documentExtension, isVisibleDocument } from '@/lib/document-formats';
import { documentViewer } from '@/lib/document-viewer';
import { isExodusPdfLink } from '@/lib/library-download-links';
import { documentResponseHeaders, isPreviewProxyTarget, testDocumentDownloadUrl } from '@/lib/test-document-proxy';
import { integratePageDocuments, loadIntegratedDocument, searchIntegratedDocuments, type IntegratedDocument } from '@/lib/integrated-documents';
import { documentSlug } from '@/lib/document-metadata';

vi.mock('@tanstack/react-start/server', () => ({ getRequest: () => new Request('http://localhost:8080/') }));
const entries = JSON.parse(readFileSync('src/data/integrated-documents/exodus.json', 'utf8')) as IntegratedDocument[];
afterEach(() => vi.restoreAllMocks());

describe('Exodus public PDF integration', () => {
  it('keeps all 329 unique verified documents visible with native PDF readers', () => {
    expect(entries).toHaveLength(329);
    expect(new Set(entries.map(entry => entry.item.pdfUrl)).size).toBe(329);
    for (const entry of entries) {
      expect(isVisibleDocument(entry.item)).toBe(true);
      expect(documentExtension(entry.item.pdfUrl)).toBe('pdf');
      expect(isPreviewProxyTarget(entry.item.pdfUrl)).toBe(true);
      expect(documentViewer(entry.item.pdfUrl)).toEqual({ kind: 'pdf', src: `/api/public/test-document?url=${encodeURIComponent(entry.item.pdfUrl)}` });
    }
  });
  it('adds documents to an existing class shelf and resolves their native details', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async input => new Response(JSON.stringify(String(input).includes('exodus') ? entries : [])));
    const entry = entries[0]!;
    expect(entry.path).toBe('SeniorOneGeographyPastPapers.html');
    const original = { pdfUrl: 'https://example.org/existing.pdf', title: 'Existing file', description: '', price: '' };
    const merged = await integratePageDocuments(entry.path, [original, entry.item]);
    expect(merged[0]).toEqual(original);
    expect(merged.filter(item => item.pdfUrl === entry.item.pdfUrl)).toHaveLength(1);
    expect(searchIntegratedDocuments(entries, entry.item.title!)).toContainEqual(entry.item);
    expect((await loadIntegratedDocument(documentSlug(entry.item), entry.path))?.item).toEqual(entry.item);
  });
  it('preserves PDF filenames in webview download addresses and response headers', () => {
    const source = entries[0]!.item.pdfUrl;
    expect(testDocumentDownloadUrl(source, 'Geography.pdf')).toBe(`/api/public/test-document/Geography.pdf?url=${encodeURIComponent(source)}`);
    const headers = documentResponseHeaders(source, new Headers());
    expect(headers.get('content-type')).toBe('application/pdf');
    expect(headers.get('content-disposition')).toContain('S1_GEOGRAPHY_BOT_3_EEB_2026.pdf');
  });
  it.each([
    'https://exoduspublishers.org/view_resource.php?id=../private.pdf&download=true',
    'https://exoduspublishers.org/view_resource.php?id=a.pdf&id=b.pdf&download=true',
    'https://exoduspublishers.org/view_resource.php?id=a.pdf&download=true&url=https://evil.example',
    'https://exoduspublishers.org/view_resource.php?id=a.pdf&download=false',
    'https://exoduspublishers.org/view_resource.php?id=a.html&download=true',
    'https://exoduspublishers.org/admin.php?id=a.pdf&download=true',
    'https://exoduspublishers.org.evil.example/view_resource.php?id=a.pdf&download=true',
    'https://user:pass@exoduspublishers.org/view_resource.php?id=a.pdf&download=true',
    'http://exoduspublishers.org/view_resource.php?id=a.pdf&download=true',
  ])('rejects unsafe Exodus endpoints: %s', source => {
    expect(isExodusPdfLink(source)).toBe(false);
    expect(isPreviewProxyTarget(source)).toBe(false);
  });
  it('does not proxy HTML detail pages', () => {
    expect(isPreviewProxyTarget('https://exoduspublishers.org/view_resource.php?id=a.pdf')).toBe(false);
  });
});