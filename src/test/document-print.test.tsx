import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { DocumentPrint } from '@/components/document-actions';
import { printDocument } from '@/lib/document-print';
import type { ResourceRecord } from '@/lib/resources';

const mocks = vi.hoisted(() => ({ resolve: vi.fn(), engine: vi.fn() }));
vi.mock('@/lib/cloudflare-documents', () => ({ resolveDocumentUrl: mocks.resolve }));
vi.mock('@/lib/pdf-thumbs', () => ({ ensurePdfJs: mocks.engine }));
const item: ResourceRecord = { title: 'Test PDF', description: '', price: '', pdfUrl: 'https://raw.githubusercontent.com/Fresh-Teacher/s1/main/test.pdf' };
function preview() {
  return { document: document.implementation.createHTMLDocument(), closed: false, focus: vi.fn(), print: vi.fn(), close: vi.fn() } as unknown as Window;
}
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.clearAllMocks(); });
describe('document printing', () => {
  it('renders every PDF page from the resolved source before invoking print', async () => {
    const stored = 'https://pub-4ab2914c29a241a28534647438d7d180.r2.dev/docs/12345678901234567890.pdf';
    mocks.resolve.mockResolvedValue(stored);
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({} as CanvasRenderingContext2D);
    const renderPage = vi.fn(() => ({ promise: Promise.resolve() }));
    const destroy = vi.fn();
    const getDocument = vi.fn(() => ({ promise: Promise.resolve({ numPages: 2, getPermissions: async () => null, getPage: async () => ({ getViewport: () => ({ width: 600, height: 800 }), render: renderPage }), destroy }) }));
    mocks.engine.mockResolvedValue({ getDocument });
    const window = preview();
    await printDocument(item, window);
    expect(getDocument).toHaveBeenCalledWith({ url: stored });
    expect(window.document.querySelectorAll('canvas')).toHaveLength(2);
    expect(renderPage).toHaveBeenCalledTimes(2);
    expect(window.print).toHaveBeenCalledOnce();
    expect(destroy).toHaveBeenCalledOnce();
    expect(window.document.querySelector('button')?.textContent).toBe('Print');
  });
  it('does not print office files or archives as web pages', async () => {
    for (const extension of ['docx', 'zip']) {
      const source = item.pdfUrl.replace('.pdf', `.${extension}`);
      mocks.resolve.mockResolvedValue(source);
      const window = preview();
      await expect(printDocument({ ...item, pdfUrl: source }, window)).rejects.toThrow('Direct printing is available for PDFs');
      expect(window.print).not.toHaveBeenCalled();
    }
  });
  it('prints the original PDF when storage resolution returns the healthy fallback', async () => {
    const source = 'https://fresh-teacher.github.io/s1/test.pdf';
    mocks.resolve.mockResolvedValue(source);
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({} as CanvasRenderingContext2D);
    const getDocument = vi.fn(() => ({ promise: Promise.resolve({ numPages: 1, getPage: async () => ({ getViewport: () => ({ width: 600, height: 800 }), render: () => ({ promise: Promise.resolve() }) }) }) }));
    mocks.engine.mockResolvedValue({ getDocument });
    const window = preview();
    await printDocument({ ...item, pdfUrl: source }, window);
    expect(getDocument).toHaveBeenCalledWith({ url: source });
    expect(window.print).toHaveBeenCalledOnce();
  });
  it('honours a PDF owner’s printing restrictions', async () => {
    mocks.resolve.mockResolvedValue(item.pdfUrl);
    const destroy = vi.fn();
    mocks.engine.mockResolvedValue({ getDocument: () => ({ promise: Promise.resolve({ numPages: 1, getPermissions: async () => [16], destroy }) }) });
    const window = preview();
    await expect(printDocument(item, window)).rejects.toThrow('owner has disabled printing');
    expect(window.print).not.toHaveBeenCalled();
    expect(destroy).toHaveBeenCalledOnce();
  });
  it('does not invoke print when the PDF is missing or broken', async () => {
    mocks.resolve.mockResolvedValue(item.pdfUrl);
    mocks.engine.mockResolvedValue({ getDocument: () => ({ promise: Promise.reject(new Error('PDF unavailable')) }) });
    const window = preview();
    await expect(printDocument(item, window)).rejects.toThrow('PDF could not be prepared for printing');
    expect(window.print).not.toHaveBeenCalled();
  });
  it('explains blocked popups instead of starting a download', async () => {
    vi.spyOn(window, 'open').mockReturnValue(null);
    render(<DocumentPrint item={item} />);
    fireEvent.click(screen.getByRole('button', { name: 'Print Test Pdf' }));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Allow pop-ups'));
    expect(mocks.resolve).not.toHaveBeenCalled();
  });
});
