import { describe, expect, it, vi } from 'vitest';
import { googleDocument } from '@/lib/google-documents';
import { isVisibleDocument } from '@/lib/document-formats';
import { documentViewer } from '@/lib/document-viewer';
import { loadNewDocuments } from '@/lib/new-documents';
import { isPreviewProxyTarget } from '@/lib/test-document-proxy';
import { mockBetaCatalogFetch } from './beta-catalog-fetch';

vi.mock('@tanstack/react-start/server', () => ({ getRequest: () => new Request('http://localhost:8080/doc/test') }));

mockBetaCatalogFetch();

describe('Google documents in Beta', () => {
  it.each([
    'https://drive.google.com/file/d/abc_123/view?usp=sharing',
    'https://drive.google.com/open?id=abc_123',
    'https://drive.google.com/uc?export=download&id=abc_123',
    'https://drive.usercontent.google.com/download?id=abc_123&export=download',
  ])('recognises and previews the public file link %s', url => {
    expect(isVisibleDocument({ pdfUrl: url })).toBe(true);
    expect(documentViewer(url)).toEqual({ kind: 'google', src: 'https://drive.google.com/file/d/abc_123/preview' });
    expect(googleDocument(url)?.downloadUrl).toBe('https://drive.google.com/uc?export=download&id=abc_123');
    expect(isPreviewProxyTarget(url)).toBe(false);
  });

  it('preserves the resource key needed for shared file access', () => {
    expect(googleDocument('https://drive.google.com/file/d/abc_123/view?resourcekey=key_456')).toEqual({
      previewUrl: 'https://drive.google.com/file/d/abc_123/preview?resourcekey=key_456',
      downloadUrl: 'https://drive.google.com/uc?export=download&id=abc_123&resourcekey=key_456',
    });
  });

  it.each([
    ['document', '?format=pdf'],
    ['presentation', '/pdf'],
    ['spreadsheets', '?format=xlsx'],
  ])('previews and exports native Google %s files', (kind, exportSuffix) => {
    const base = `https://docs.google.com/${kind}/d/abc_123`;
    expect(isVisibleDocument({ pdfUrl: `${base}/edit` })).toBe(true);
    expect(documentViewer(`${base}/edit`)).toEqual({ kind: 'google', src: `${base}/preview` });
    expect(googleDocument(`${base}/edit`)?.downloadUrl).toBe(`${base}/export${exportSuffix}`);
  });

  it.each([
    'https://drive.google.com/drive/folders/abc_123',
    'https://drive.google.com/open',
    'https://drive.google.com/open?id=bad%2Fid',
    'https://drive.google.com.evil.example/file/d/abc_123/view',
    'http://drive.google.com/file/d/abc_123/view',
    'https://user:pass@drive.google.com/file/d/abc_123/view',
    'https://drive.google.com:444/file/d/abc_123/view',
    'https://docs.google.com/forms/d/abc_123/edit',
    'https://www.youtube.com/watch?v=abc_123',
  ])('does not treat unsupported or deceptive links as Google documents: %s', url => {
    expect(googleDocument(url)).toBeNull();
    expect(isVisibleDocument({ pdfUrl: url })).toBe(false);
  });

  it('includes the actual Sharebility handwriting workbook in the Top Class listing', async () => {
    const items = await loadNewDocuments('top');
    expect(items?.some(item => item.pdfUrl === 'https://drive.google.com/file/d/1-zTwSDDxY1Nl2rxBkdIK5U22PADv9iJg/view?usp=sharing')).toBe(true);
  });
});