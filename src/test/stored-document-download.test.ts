import { afterEach, expect, it, vi } from 'vitest';
import { serveDocument } from '@/lib/test-document-serve';
import { downloadFile } from '@/lib/file-download';
import { forgetDocumentChecks } from '@/lib/cloudflare-documents';
const stored = 'https://pub-4ab2914c29a241a28534647438d7d180.r2.dev/docs/b672cbc81de741194337';
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); forgetDocumentChecks(); });
it('streams only the public stored document under the Android filename', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('%PDF-1.5', { headers: { 'content-type': 'application/pdf' } })));
  const response = await serveDocument({ request: new Request(`http://localhost/api/public/test-document/Handwriting.pdf?url=${encodeURIComponent(stored)}`) });
  expect(response.status).toBe(200);
  expect(response.headers.get('content-disposition')).toBe("attachment; filename*=UTF-8''Handwriting.pdf");
  expect(await response.text()).toBe('%PDF-1.5');
});
it('marks named provider downloads as attachments while plain preview addresses stay inline', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('%PDF-1.5', { headers: { 'content-type': 'application/pdf' } })));
  const source = 'https://www.mukalele.net/sharebility/uploads/Notes.pdf';
  const named = await serveDocument({ request: new Request(`http://localhost/api/public/test-document/Notes.pdf?url=${encodeURIComponent(source)}`) });
  const preview = await serveDocument({ request: new Request(`http://localhost/api/public/test-document?url=${encodeURIComponent(source)}`) });
  expect(named.headers.get('content-disposition')).toBe("attachment; filename*=UTF-8''Notes.pdf");
  expect(preview.headers.get('content-disposition')).toContain('inline;');
});
it('rejects redirects outside the stored documents allowlist', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 302, headers: { location: 'https://private.example/file' } })));
  const response = await serveDocument({ request: new Request(`http://localhost/api/public/test-document/Notes.pdf?url=${encodeURIComponent(stored)}`) });
  expect(response.status).toBe(502);
  expect(fetch).toHaveBeenCalledTimes(1);
});
it('gives an Android wrapper a named stored-file address without any Google or blob handover', async () => {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (Linux; Android 13; wv) Version/4.0 Chrome/120.0.0.0 Mobile Safari/537.36');
  vi.stubGlobal('fetch', vi.fn().mockImplementation(async () => new Response('%PDF', { headers: { 'content-type': 'application/pdf' } })));
  let clicked: HTMLAnchorElement | null = null;
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) { clicked = this; });
  expect(await downloadFile('https://drive.google.com/file/d/1-zTwSDDxY1Nl2rxBkdIK5U22PADv9iJg/view?usp=sharing', true, 'Handwriting')).toBe(true);
  expect((clicked as HTMLAnchorElement | null)?.getAttribute('href')).toContain('/api/public/test-document/Handwriting.pdf?url=');
  expect((clicked as HTMLAnchorElement | null)?.getAttribute('href')).toContain(encodeURIComponent(stored));
});
it('downloads from the stored copy itself on the static site, which has no document endpoint', async () => {
  vi.stubEnv('VITE_PUBLIC_SITE_URL', 'https://freshteachers.technology');
  vi.stubEnv('VITE_GITHUB_PAGES', 'true');
  try {
    vi.stubGlobal('fetch', vi.fn().mockImplementation(async () => new Response(null, { headers: { 'content-type': 'application/pdf' } })));
    let clicked: HTMLAnchorElement | null = null;
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) { clicked = this; });
    const source = 'https://www.asbatdigitallibrary.org/api/cloudflare/view?key=d645e773-8d15-4791-a922-b5bcbdc449de-P.7-SST-PRE-PLE-SET-3.pdf';
    expect(await downloadFile(source, true, 'P.7 SST Pre PLE Set 3')).toBe(true);
    expect((clicked as HTMLAnchorElement | null)?.getAttribute('href')).toBe('https://pub-4ab2914c29a241a28534647438d7d180.r2.dev/docs/f48b79b35e9f922632ca.pdf');
  } finally { vi.unstubAllEnvs(); }
});
