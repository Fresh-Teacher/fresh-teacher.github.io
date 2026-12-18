import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { DocumentViewer } from '@/components/document-viewer';
import { forgetDocumentChecks } from '@/lib/cloudflare-documents';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); forgetDocumentChecks(); });
// No stored copy answers, so the reader settles on the original address.
const noStoredCopy = () => vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
it('shows original Office access controls without mounting an external preview', async () => {
  noStoredCopy();
  const source = 'https://www.asbatdigitallibrary.org/api/cloudflare/view?key=Notes.pptx';
  const { container } = render(<DocumentViewer item={{ title: 'Lesson notes', description: '', price: '', pdfUrl: source }} />);
  expect(await screen.findByRole('heading', { name: 'PPTX file' })).toBeVisible();
  expect(screen.getByRole('button', { name: 'Download Lesson Notes' })).toBeVisible();
  expect(screen.getByRole('link', { name: 'Open original PPTX file' })).toHaveAttribute('href', source);
  expect(container.querySelector('iframe')).toBeNull();
});
it.each(['https://www.mukalele.net/sharebility/uploads/Notes.pptx', 'https://sharebility.b-cdn.net/Notes.pptx'])('offers original Office controls for %s', async source => {
  noStoredCopy();
  const { container } = render(<DocumentViewer item={{ title: 'Lesson notes', description: '', price: '', pdfUrl: source }} />);
  expect(await screen.findByRole('button', { name: 'Download Lesson Notes' })).toBeVisible();
  expect(container.querySelector('iframe')).toBeNull();
});
it('resolves an extensionless library file before choosing its viewer', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { headers: { 'content-type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'content-disposition': 'inline; filename="Notes.docx"' } })));
  render(<DocumentViewer item={{ title: 'Lesson notes', description: '', price: '', pdfUrl: 'https://sharebility.net/download/notes/?wpdmdl=123' }} />);
  expect(await screen.findByRole('heading', { name: 'DOCX file' })).toBeVisible();
  expect(fetch).toHaveBeenCalledWith(expect.stringContaining('/api/public/test-document'), expect.objectContaining({ method: 'HEAD' }));
});