import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { DocumentViewer } from '@/components/document-viewer';
import { cloudflareDocumentUrl } from '@/lib/cloudflare-documents';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
it('shows stored Office access controls without mounting an external preview', async () => {
  const source = 'https://www.asbatdigitallibrary.org/api/cloudflare/view?key=Notes.pptx';
  const { container } = render(<DocumentViewer item={{ title: 'Lesson notes', description: '', price: '', pdfUrl: source }} />);
  expect(await screen.findByRole('heading', { name: 'PPTX file' })).toBeVisible();
  expect(screen.getByRole('button', { name: 'Download Lesson Notes' })).toBeVisible();
  expect(screen.getByRole('link', { name: 'Open original PPTX file' })).toHaveAttribute('href', cloudflareDocumentUrl(source));
  expect(container.querySelector('iframe')).toBeNull();
});
it.each(['https://www.mukalele.net/sharebility/uploads/Notes.pptx', 'https://sharebility.b-cdn.net/Notes.pptx'])('offers stored Office controls for %s', async source => {
  const { container } = render(<DocumentViewer item={{ title: 'Lesson notes', description: '', price: '', pdfUrl: source }} />);
  expect(await screen.findByRole('button', { name: 'Download Lesson Notes' })).toBeVisible();
  expect(container.querySelector('iframe')).toBeNull();
});
it('resolves an extensionless library file before choosing its viewer', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { headers: { 'content-type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'content-disposition': 'inline; filename="Notes.docx"' } })));
  render(<DocumentViewer item={{ title: 'Lesson notes', description: '', price: '', pdfUrl: 'https://sharebility.net/download/notes/?wpdmdl=123' }} />);
  expect(await screen.findByRole('heading', { name: 'DOCX file' })).toBeVisible();
  expect(fetch).toHaveBeenCalledExactlyOnceWith(cloudflareDocumentUrl('https://sharebility.net/download/notes/?wpdmdl=123'), expect.objectContaining({ method: 'HEAD' }));
});