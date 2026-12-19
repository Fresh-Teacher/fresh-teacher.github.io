import { afterEach, expect, it, vi } from 'vitest';

const saved = vi.hoisted(() => ({ read: vi.fn(), save: vi.fn() }));
vi.mock('@/lib/thumbnail-cache', () => ({ readThumbnail: saved.read, saveThumbnail: saved.save }));
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); vi.resetModules(); saved.read.mockReset(); saved.save.mockReset(); });

it('uses a saved cover and page count without loading PDF.js or the PDF', async () => {
  saved.read.mockResolvedValue({ src: 'data:image/jpeg;base64,saved', pages: 12 });
  const append = vi.spyOn(document.body, 'appendChild');
  const { pdfThumbnail, pdfPageCount } = await import('@/lib/pdf-thumbs');
  expect(await pdfThumbnail('https://example.com/saved.pdf')).toBe('data:image/jpeg;base64,saved');
  expect(pdfPageCount('https://example.com/saved.pdf')).toBe(12);
  expect(append).not.toHaveBeenCalled();
  expect(await pdfThumbnail('https://example.com/saved.pdf')).toBe('data:image/jpeg;base64,saved');
  expect(saved.read).toHaveBeenCalledTimes(1);
});

it('uses a Cloudflare prebaked cover without downloading a PDF or loading pdf.js', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { headers: { 'content-type': 'image/webp' } })));
  const { pdfThumbnail } = await import('@/lib/pdf-thumbs');
  expect(await pdfThumbnail('https://drive.google.com/file/d/abc/view')).toMatch(/\/thumbs\/[a-f0-9]{20}\.webp$/);
  expect(saved.read).not.toHaveBeenCalled();
});
it('falls back to a cached rendered PDF cover when a prebaked image is missing', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 404 })));
  saved.read.mockResolvedValue({ src: 'data:image/jpeg;base64,rendered' });
  const { pdfThumbnail } = await import('@/lib/pdf-thumbs');
  expect(await pdfThumbnail('https://drive.google.com/file/d/abc/view')).toBe('data:image/jpeg;base64,rendered');
});
it('renders the first page when no prebaked or cached cover exists', async () => {
  saved.read.mockResolvedValue(null);
  const rendered = vi.fn().mockReturnValue({ promise: Promise.resolve() });
  const destroy = vi.fn();
  const pdf = { numPages: 3, getPage: vi.fn().mockResolvedValue({ getViewport: () => ({ width: 240, height: 320 }), render: rendered }), destroy };
  const getDocument = vi.fn().mockReturnValue({ promise: Promise.resolve(pdf) });
  Object.assign(window, { pdfjsLib: { GlobalWorkerOptions: {}, getDocument } });
  const append = document.body.appendChild.bind(document.body);
  vi.spyOn(document.body, 'appendChild').mockImplementation(node => {
    const result = append(node);
    if (node instanceof HTMLScriptElement) queueMicrotask(() => node.dispatchEvent(new Event('load')));
    return result;
  });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ fillRect: vi.fn() } as unknown as CanvasRenderingContext2D);
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/jpeg;base64,first-page');
  vi.stubGlobal('fetch', vi.fn().mockImplementation(async (url: string) => url.includes('/thumbs/')
    ? new Response(null, { status: 404 }) : new Response(null, { headers: { 'content-type': 'application/pdf' } })));
  const { pdfThumbnail } = await import('@/lib/pdf-thumbs');
  expect(await pdfThumbnail('https://drive.google.com/file/d/renderme/view')).toBe('data:image/jpeg;base64,first-page');
  expect(getDocument).toHaveBeenCalledWith(expect.objectContaining({ url: expect.stringContaining('/docs/') }));
  expect(rendered).toHaveBeenCalledTimes(1);
  expect(destroy).toHaveBeenCalledTimes(1);
});
