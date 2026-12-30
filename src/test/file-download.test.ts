import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { downloadFile } from '@/lib/file-download';
import { cloudflareDocumentUrl, forgetDocumentChecks } from '@/lib/cloudflare-documents';

const clicked: HTMLAnchorElement[] = [];
const createObjectURL = vi.fn(() => 'blob:must-not-be-used');
const watchClicks = () => {
  const listener = (event: MouseEvent) => {
    if (event.target instanceof HTMLAnchorElement) { event.preventDefault(); clicked.push(event.target); }
  };
  document.addEventListener('click', listener);
  return () => document.removeEventListener('click', listener);
};

const appUserAgent = 'Mozilla/5.0 (Linux; Android 13; SM-A145F; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/120.0.0.0 Mobile Safari/537.36';

describe('Full-file direct download', () => {
  beforeEach(() => {
    vi.stubGlobal('URL', class extends URL {
      static override createObjectURL = createObjectURL;
      static override revokeObjectURL = vi.fn();
    });
  });

  it('gives TutorView files a named same-origin download address without fetching the file', async () => {
    serve(false);
    const stop = watchClicks();
    const source = 'https://api.tutorview.net/api/v1/main/r2_file?file=My%20Notes.pdf&cat=pdf';
    expect(await downloadFile(source)).toBe(true);
    stop();
    const address = new URL(clicked[0]?.href ?? '');
    expect(address.pathname).toBe('/api/public/test-document/My%20Notes.pdf');
    expect(address.searchParams.get('url')).toBe(source);
    expect(clicked[0]?.download).toBe('My Notes.pdf');
    expect(vi.mocked(fetch).mock.calls.every(([, init]) => init?.method === 'HEAD')).toBe(true);
    expect(createObjectURL).not.toHaveBeenCalled();
  });

  it('downloads a stored document through its named address under the original filename', async () => {
    serve(true);
    const stop = watchClicks();
    const source = 'https://www.asbatdigitallibrary.org/api/cloudflare/view?key=folder%2FMy%20Notes.pdf';
    const stored = cloudflareDocumentUrl(source);
    expect(stored).not.toBeNull();
    expect(await downloadFile(source)).toBe(true);
    stop();
    expect(fetch).toHaveBeenCalledWith(stored, expect.objectContaining({ method: 'HEAD' }));
    const address = new URL(clicked[0]?.href ?? '');
    expect(address.pathname).toBe('/api/public/test-document/My%20Notes.pdf');
    expect(address.searchParams.get('url')).toBe(stored);
    expect(clicked[0]?.download).toBe('My Notes.pdf');
    expect(createObjectURL).not.toHaveBeenCalled();
  });

  it.each(['desktop browser', appUserAgent])('uses the same direct web address in a %s', async userAgent => {
    vi.stubGlobal('fetch', vi.fn());
    if (userAgent !== 'desktop browser') vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(userAgent);
    const stop = watchClicks();
    const source = 'https://fresh-teacher.github.io/p6/P.6-SST.pdf';
    expect(await downloadFile(source)).toBe(true);
    stop();
    expect(clicked[0]?.getAttribute('href')).toBe(source);
    expect(clicked[0]?.download).toBe('P.6-SST.pdf');
    expect(fetch).not.toHaveBeenCalled();
    expect(createObjectURL).not.toHaveBeenCalled();
  });

  it('keeps literal hash characters in captured filenames', async () => {
    vi.stubGlobal('fetch', vi.fn());
    const stop = watchClicks();
    expect(await downloadFile('https://fresh-teacher.github.io/p6/P.6#CREATIVE PRINTERS SCIENCE.pdf')).toBe(true);
    stop();
    expect(clicked[0]?.download).toBe('P.6#CREATIVE PRINTERS SCIENCE.pdf');
  });

  it('uses the provider filename for an extensionless library download', async () => {
    serve(false, new Headers({
      'content-disposition': 'inline; filename="Original.docx"',
      'content-type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    }));
    const stop = watchClicks();
    const source = 'https://sharebility.net/download/notes/?wpdmdl=123';
    expect(await downloadFile(source)).toBe(true);
    stop();
    const address = new URL(clicked[0]?.href ?? '');
    expect(address.pathname).toBe('/api/public/test-document/Original.docx');
    expect(address.searchParams.get('url')).toBe(source);
    expect(clicked[0]?.download).toBe('Original.docx');
    expect(fetch).toHaveBeenCalledWith(`/api/public/test-document?url=${encodeURIComponent(source)}`, expect.objectContaining({ method: 'HEAD' }));
  });

  it('still hands over a direct link when filename metadata is unavailable', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    const stop = watchClicks();
    const source = 'https://sharebility.net/download/notes/?wpdmdl=123';
    expect(await downloadFile(source, true, 'Lesson Notes')).toBe(true);
    stop();
    expect(clicked[0]?.getAttribute('href')).toContain('/api/public/test-document/Lesson%20Notes?url=');
    expect(createObjectURL).not.toHaveBeenCalled();
  });

  it('opens an unmigrated Google download directly', async () => {
    serve(false);
    const stop = watchClicks();
    const source = 'https://drive.google.com/open?id=abc_123';
    expect(await downloadFile(source)).toBe(true);
    stop();
    expect(clicked[0]?.href).toBe('https://drive.google.com/uc?export=download&id=abc_123');
    expect(clicked[0]?.target).toBe('_blank');
    expect(clicked[0]?.hasAttribute('download')).toBe(false);
  });

  it('uses the stored copy and detected type for a migrated Google document', async () => {
    serve(true, new Headers({ 'content-type': 'application/pdf' }));
    const stop = watchClicks();
    const source = 'https://drive.google.com/file/d/1-zTwSDDxY1Nl2rxBkdIK5U22PADv9iJg/view?usp=sharing';
    expect(await downloadFile(source, true, 'Handwriting')).toBe(true);
    stop();
    expect(clicked[0]?.getAttribute('href')).toContain('/api/public/test-document/Handwriting.pdf?url=');
    expect(clicked[0]?.getAttribute('href')).toContain(encodeURIComponent(cloudflareDocumentUrl(source) ?? ''));
  });

  it.each(['pdf', 'docx', 'zip', 'rar'])('gives Asbat %s files a direct named download', async extension => {
    serve(false);
    const stop = watchClicks();
    const source = `https://www.asbatdigitallibrary.org/api/cloudflare/view?key=folder%2FMy%20Notes.${extension}`;
    expect(await downloadFile(source)).toBe(true);
    stop();
    const address = new URL(clicked[0]?.href ?? '');
    expect(address.pathname).toBe(`/api/public/test-document/My%20Notes.${extension}`);
    expect(address.searchParams.get('url')).toBe(source);
    expect(clicked[0]?.download).toBe(`My Notes.${extension}`);
    expect(createObjectURL).not.toHaveBeenCalled();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    forgetDocumentChecks();
    vi.restoreAllMocks();
    clicked.length = 0;
    createObjectURL.mockClear();
  });

  const serve = (stored: boolean, metadata = new Headers({ 'content-type': 'application/pdf' })) => {
    vi.stubGlobal('fetch', vi.fn().mockImplementation(async (input, init) => {
      const address = String(input);
      if (init?.method === 'HEAD' && address.startsWith('/api/public/test-document')) {
        return new Response(null, { status: 200, headers: metadata });
      }
      return new Response(null, { status: stored ? 200 : 404, headers: metadata });
    }));
  };
});
