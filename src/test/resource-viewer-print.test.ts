import { afterEach, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ print: vi.fn().mockResolvedValue({ url: '/test.pdf', dialogRequested: true }), flipBook: vi.fn(), trigger: vi.fn() }));
vi.mock('@/lib/document-print', () => ({ printPdf: mocks.print, openPrintPdf: vi.fn() }));
vi.mock('@/lib/cloudflare-documents', () => ({ resolveDocumentUrl: vi.fn(async url => url) }));
vi.mock('@/lib/viewer-loading', () => ({ hideViewerLoading: vi.fn(), hideViewerLoadingWhenReady: vi.fn() }));
vi.mock('sonner', () => ({ toast: { info: vi.fn(), error: vi.fn() } }));
import { openResourceViewer } from '@/lib/resource-viewer';
afterEach(() => { vi.restoreAllMocks(); document.body.replaceChildren(); });
it('disables the submenu and sends the flipbook print click to the native PDF flow', async () => {
  Object.assign(window, { jQuery: () => ({ flipBook: mocks.flipBook, trigger: mocks.trigger }) });
  const append = document.body.appendChild.bind(document.body);
  vi.spyOn(document.body, 'appendChild').mockImplementation(node => {
    const result = append(node);
    if (node instanceof HTMLScriptElement) queueMicrotask(() => node.dispatchEvent(new Event('load')));
    return result;
  });
  const element = document.createElement('button');
  await openResourceViewer(element, { title: 'Test PDF', pdfUrl: 'https://example.com/test.pdf', description: '', price: '' });
  expect(mocks.flipBook).toHaveBeenCalledWith(expect.objectContaining({ printMenu: false, btnPrint: { enabled: true, title: 'Print PDF' } }));
  const print = document.createElement('button');
  print.dataset['name'] = 'btnPrint';
  document.body.append(print);
  const vendor = vi.fn();
  print.addEventListener('click', vendor);
  print.click();
  expect(mocks.print).toHaveBeenCalledWith('https://example.com/test.pdf', 'Test PDF.pdf');
  expect(vendor).not.toHaveBeenCalled();
});
