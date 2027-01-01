import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { DocumentPrint } from '@/components/document-actions';
import { printDocument, printPdf } from '@/lib/document-print';
import type { ResourceRecord } from '@/lib/resources';

const mocks = vi.hoisted(() => ({ resolve: vi.fn() }));
vi.mock('@/lib/cloudflare-documents', async importOriginal => ({ ...await importOriginal<typeof import('@/lib/cloudflare-documents')>(), resolveDocumentUrl: mocks.resolve }));
const item: ResourceRecord = { title: 'Test PDF', description: '', price: '', pdfUrl: 'https://raw.githubusercontent.com/Fresh-Teacher/s1/main/test.pdf' };
afterEach(() => { cleanup(); document.querySelectorAll('[data-document-print]').forEach(node => node.remove()); vi.restoreAllMocks(); vi.clearAllMocks(); vi.unstubAllEnvs(); });
describe('document printing', () => {
  it('hands the original PDF to its native viewer without canvas rendering or blank popups', async () => {
    mocks.resolve.mockResolvedValue(item.pdfUrl);
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    const open = vi.spyOn(window, 'open');
    expect(await printDocument(item)).toEqual({ url: item.pdfUrl, dialogRequested: false });
    expect(click).toHaveBeenCalledOnce();
    expect(open).not.toHaveBeenCalled();
    expect(document.querySelector('canvas')).toBeNull();
  });
  it('prints a stored PDF through the inline endpoint after the frame loads', async () => {
    const stored = 'https://pub-4ab2914c29a241a28534647438d7d180.r2.dev/docs/12345678901234567890.pdf';
    const result = printPdf(stored, item.title!);
    const frame = document.querySelector<HTMLIFrameElement>('[data-document-print]')!;
    expect(frame.src).toContain('/api/public/test-document?url=');
    expect(frame.src).not.toContain('/test-document/Test');
    const print = vi.spyOn(frame.contentWindow!, 'print').mockImplementation(() => {});
    vi.spyOn(frame.contentWindow!, 'focus').mockImplementation(() => {});
    frame.dispatchEvent(new Event('load'));
    expect((await result).dialogRequested).toBe(true);
    expect(print).toHaveBeenCalledOnce();
    frame.contentWindow!.dispatchEvent(new Event('afterprint'));
    expect(frame.isConnected).toBe(false);
  });
  it('opens stored PDFs directly on the custom static domain', async () => {
    vi.stubEnv('VITE_PUBLIC_SITE_URL', 'https://freshteachers.technology');
    vi.stubEnv('VITE_GITHUB_PAGES', 'true');
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    const stored = 'https://pub-4ab2914c29a241a28534647438d7d180.r2.dev/docs/12345678901234567890.pdf';
    expect(await printPdf(stored, item.title!)).toEqual({ url: stored, dialogRequested: false });
    expect(click).toHaveBeenCalledOnce();
    expect(document.querySelector('iframe')).toBeNull();
  });

  it('offers the PDF viewer when frame printing is blocked', async () => {
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    const result = printPdf('/test.pdf', 'Test PDF');
    const frame = document.querySelector<HTMLIFrameElement>('[data-document-print]')!;
    vi.spyOn(frame.contentWindow!, 'focus').mockImplementation(() => {});
    vi.spyOn(frame.contentWindow!, 'print').mockImplementation(() => { throw new Error('Blocked'); });
    frame.dispatchEvent(new Event('load'));
    expect((await result).dialogRequested).toBe(false);
    expect(click).toHaveBeenCalledOnce();
    expect(frame.isConnected).toBe(false);
  });
  it('opens the native viewer on Android rather than printing an unsupported hidden frame', async () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Android; wv');
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    expect((await printPdf('/test.pdf', 'Test PDF')).dialogRequested).toBe(false);
    expect(click).toHaveBeenCalledOnce();
    expect(document.querySelector('iframe')).toBeNull();
  });
  it('does not print office files or archives as web pages', async () => {
    for (const extension of ['docx', 'zip']) {
      const source = item.pdfUrl.replace('.pdf', `.${extension}`);
      mocks.resolve.mockResolvedValue(source);
      await expect(printDocument({ ...item, pdfUrl: source })).rejects.toThrow('Direct printing is available for PDFs');
    }
  });
  it('keeps a user-clickable fallback without asking users to enable blank popups', async () => {
    mocks.resolve.mockResolvedValue(item.pdfUrl);
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    render(<DocumentPrint item={item} />);
    fireEvent.click(screen.getByRole('button', { name: 'Print Test Pdf' }));
    await waitFor(() => expect(screen.getByRole('link', { name: 'open PDF to print' })).toHaveAttribute('href', item.pdfUrl));
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
