import { afterEach, describe, expect, it, vi } from 'vitest';
import { downloadFile } from '@/lib/file-download';
import { cloudflareDocumentUrl, forgetDocumentChecks } from '@/lib/cloudflare-documents';

const clicked: HTMLAnchorElement[] = [];
const watchClicks = () => {
  const listener = (event: MouseEvent) => {
    if (event.target instanceof HTMLAnchorElement) { event.preventDefault(); clicked.push(event.target); }
  };
  document.addEventListener('click', listener);
  return () => document.removeEventListener('click', listener);
};

describe('Full-file download', () => {
  it('saves TutorView files through same-origin access using the query filename', async () => {
    serve('%PDF-1.4 whole document');
    const stop = watchClicks();
    const source = 'https://api.tutorview.net/api/v1/main/r2_file?file=My%20Notes.pdf&cat=pdf';
    expect(await downloadFile(source)).toBe(true);
    stop();
    expect(fetch).toHaveBeenCalledWith(`/api/public/test-document?url=${encodeURIComponent(source)}`);
    expect(clicked[0]?.download).toBe('My Notes.pdf');
  });
  it('downloads a migrated document from Cloudflare under its original filename', async () => {
    serve('%PDF-1.4 whole document', true);
    const stop = watchClicks();
    const source = 'https://www.asbatdigitallibrary.org/api/cloudflare/view?key=folder%2FMy%20Notes.pdf';
    const stored = cloudflareDocumentUrl(source);
    expect(stored).not.toBeNull();
    expect(await downloadFile(source)).toBe(true);
    stop();
    expect(fetch).toHaveBeenNthCalledWith(1, stored, expect.objectContaining({ method: 'HEAD' }));
    expect(fetch).toHaveBeenNthCalledWith(2, stored);
    expect(clicked[0]?.download).toBe('My Notes.pdf');
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    forgetDocumentChecks();
    vi.restoreAllMocks();
    clicked.length = 0;
  });

  const serve = (body: string, stored = false) => {
    vi.stubGlobal('fetch', vi.fn().mockImplementation(async (_input, init) => init?.method === 'HEAD'
      ? { ok: stored }
      : { ok: true, blob: async () => new Blob([body]) }));
    vi.stubGlobal('URL', class extends URL { static override createObjectURL = vi.fn(() => 'blob:sharebility/file'); static override revokeObjectURL = vi.fn(); });
  };

  const appUserAgent = 'Mozilla/5.0 (Linux; Android 13; SM-A145F; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/120.0.0.0 Mobile Safari/537.36';

  it('gives the Android app a web address instead of a blob link', async () => {
    serve('%PDF-1.4 whole document');
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(appUserAgent);
    const stop = watchClicks();
    expect(await downloadFile('https://fresh-teacher.github.io/p6/P.6-SST.pdf')).toBe(true);
    stop();
    expect(clicked[0]?.getAttribute('href')).toBe('https://fresh-teacher.github.io/p6/P.6-SST.pdf');
    expect(clicked[0]?.download).toBe('P.6-SST.pdf');
    expect(URL.createObjectURL).not.toHaveBeenCalled();
  });

  it.each(['pdf', 'docx'])('gives the Android app a library %s address that ends in the file name', async extension => {
    serve('whole document');
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(appUserAgent);
    const stop = watchClicks();
    const source = `https://www.asbatdigitallibrary.org/api/cloudflare/view?key=folder%2FMy%20Notes.${extension}`;
    expect(await downloadFile(source)).toBe(true);
    stop();
    const address = new URL(clicked[0]?.href ?? '');
    expect(address.pathname).toBe(`/api/public/test-document/My%20Notes.${extension}`);
    expect(address.searchParams.get('url')).toBe(source);
    expect(clicked[0]?.download).toBe(`My Notes.${extension}`);
    expect(URL.createObjectURL).not.toHaveBeenCalled();
  });

  it('gives the Android app a named address even when the document has a stored copy', async () => {
    serve('whole document', true);
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(appUserAgent);
    const stop = watchClicks();
    const source = 'https://www.asbatdigitallibrary.org/api/cloudflare/view?key=folder%2FMy%20Notes.pdf';
    expect(await downloadFile(source)).toBe(true);
    stop();
    const address = new URL(clicked[0]?.href ?? '');
    expect(address.pathname).toBe('/api/public/test-document/My%20Notes.pdf');
    expect(address.searchParams.get('url')).toBe(source);
  });

  it('gives the Android app the original address when the page cannot read the file', async () => {
    serve('unused');
    vi.mocked(fetch).mockRejectedValue(new TypeError('Failed to fetch'));
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(appUserAgent);
    const stop = watchClicks();
    expect(await downloadFile('https://example.org/files/Notes.pdf')).toBe(true);
    stop();
    expect(clicked[0]?.getAttribute('href')).toBe('https://example.org/files/Notes.pdf');
    expect(URL.createObjectURL).not.toHaveBeenCalled();
  });

  it('never gives the Android app a library error page', async () => {
    serve('login required');
    vi.mocked(fetch).mockResolvedValue({ ok: true, headers: new Headers({ 'content-type': 'text/html' }) } as Response);
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(appUserAgent);
    const stop = watchClicks();
    expect(await downloadFile('https://sharebility.net/download/notes/?wpdmdl=123')).toBe(false);
    stop();
    expect(clicked).toHaveLength(0);
  });

  it('saves the whole file under its own name', async () => {
    serve('%PDF-1.4 whole document');
    const stop = watchClicks();
    const ok = await downloadFile('https://fresh-teacher.github.io/p6/P.6-SST.pdf');
    stop();
    expect(ok).toBe(true);
    expect(clicked).toHaveLength(1);
    const [anchor] = clicked;
    expect(anchor?.getAttribute('download')).toBe('P.6-SST.pdf');
    expect(anchor?.getAttribute('href')).toBe('blob:sharebility/file');
  });

  it('keeps literal hash characters in captured filenames', async () => {
    serve('%PDF-1.4 whole document');
    const stop = watchClicks();
    const ok = await downloadFile('https://fresh-teacher.github.io/p6/P.6#CREATIVE PRINTERS SCIENCE.pdf');
    stop();
    expect(ok).toBe(true);
    const [anchor] = clicked;
    expect(anchor?.getAttribute('download')).toBe('P.6#CREATIVE PRINTERS SCIENCE.pdf');
  });

  it('reports failure when the file cannot be fetched', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }));
    expect(await downloadFile('https://fresh-teacher.github.io/p6/P.6-SST.pdf')).toBe(false);
    expect(clicked).toHaveLength(0);
  });
  it('saves an extensionless Sharebility download with its resolved filename and MIME', async () => {
    serve('whole document');
    vi.mocked(fetch).mockResolvedValue({ ok: true, headers: new Headers({ 'content-disposition': 'inline; filename="Original.docx"' }), blob: async () => new Blob(['PK Office file'], { type: 'application/pdf' }) } as Response);
    const stop = watchClicks();
    expect(await downloadFile('https://sharebility.net/download/notes/?wpdmdl=123')).toBe(true);
    stop();
    expect(clicked[0]?.download).toBe('Original.docx');
    expect((vi.mocked(URL.createObjectURL).mock.calls[0]?.[0] as Blob).type).toBe('application/vnd.openxmlformats-officedocument.wordprocessingml.document');
  });
  it('never saves a library error page as a document', async () => {
    serve('login required');
    vi.mocked(fetch).mockResolvedValue({ ok: true, headers: new Headers({ 'content-type': 'text/html' }) } as Response);
    expect(await downloadFile('https://sharebility.net/download/notes/?wpdmdl=123')).toBe(false);
    expect(URL.createObjectURL).not.toHaveBeenCalled();
  });

  it('checks Cloudflare before handing an unmigrated Google download to the browser', async () => {
    vi.stubGlobal('fetch', vi.fn());
    const stop = watchClicks();
    const source = 'https://drive.google.com/open?id=abc_123';
    expect(await downloadFile(source)).toBe(true);
    stop();
    expect(fetch).toHaveBeenCalledWith(cloudflareDocumentUrl(source), expect.objectContaining({ method: 'HEAD' }));
    expect(clicked[0]?.href).toBe('https://drive.google.com/uc?export=download&id=abc_123');
    expect(clicked[0]?.target).toBe('_blank');
    expect(clicked[0]?.hasAttribute('download')).toBe(false);
  });

  it.each(['pdf', 'docx', 'zip', 'rar'])('downloads Asbat %s files through same-origin access with the correct filename', async extension => {
    serve('whole document');
    const stop = watchClicks();
    const source = `https://www.asbatdigitallibrary.org/api/cloudflare/view?key=folder%2FMy%20Notes.${extension}`;
    expect(await downloadFile(source)).toBe(true);
    stop();
    expect(fetch).toHaveBeenCalledWith(`/api/public/test-document?url=${encodeURIComponent(source)}`);
    expect(clicked[0]?.download).toBe(`My Notes.${extension}`);
  });
  it.each([
    ['pptx', 'application/vnd.openxmlformats-officedocument.presentationml.presentation'],
    ['docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
    ['xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
    ['zip', 'application/zip'],
  ])('relabels an incorrectly served PDF blob as %s', async (extension, mime) => {
    serve('PK whole Office file');
    vi.mocked(fetch).mockResolvedValue({ ok: true, blob: async () => new Blob(['PK whole Office file'], { type: 'application/pdf' }) } as Response);
    const stop = watchClicks();
    const source = `https://www.asbatdigitallibrary.org/api/cloudflare/view?key=My%20Notes.${extension}`;
    expect(await downloadFile(`/api/public/test-document?url=${encodeURIComponent(source)}`)).toBe(true);
    stop();
    expect(clicked[0]?.download).toBe(`My Notes.${extension}`);
    const blob = vi.mocked(URL.createObjectURL).mock.calls[0]?.[0] as Blob;
    expect(blob.type).toBe(mime);
    expect(blob.size).toBeGreaterThan(0);
  });
});
