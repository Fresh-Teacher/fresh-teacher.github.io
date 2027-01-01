import { isStoredDocumentUrl } from './cloudflare-documents';
import { documentExtension, documentMimeType, isDocumentFile } from './document-formats';
import { isExodusPdfLink, isLibraryDownloadLink } from './library-download-links';
export { isLibraryDownloadLink } from './library-download-links';

// Public library files that need same-origin access for readers and downloads.
export const PREVIEW_PROXY_HOSTS = new Set(['www.asbatdigitallibrary.org', 'asbatdigitallibrary.org', 'sharebility.b-cdn.net', 'sharebility.net', 'www.sharebility.net', 'mukalele.net', 'www.mukalele.net', 'exoticnotes.com', 'api.tutorview.net', 'teacher.ac', 'exoduspublishers.org']);
export const PREVIEW_PROXY_PATH = '/api/public/test-document';

export function isPreviewProxyTarget(url: string) {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' || !PREVIEW_PROXY_HOSTS.has(parsed.hostname) || parsed.username || parsed.password || parsed.port) return false;
    if (parsed.hostname === 'exoduspublishers.org') return isExodusPdfLink(url) && parsed.searchParams.get('download') === 'true';
    if (parsed.hostname === 'teacher.ac') {
      const path = decodeURIComponent(parsed.pathname);
      return url.startsWith('https://teacher.ac/') && !/[\\\x00-\x1f]/.test(path) && !path.split('/').some(segment => segment === '.' || segment === '..') && parsed.pathname.startsWith('/wp-content/uploads/') && isDocumentFile(`${parsed.origin}${parsed.pathname}`);
    }
    if (parsed.hostname === 'exoticnotes.com') return /^\/(?:books|(?:notes|papers|schemes-of-work)\/(?:primary|nursery|university|secondary\/(?:a-level|o-level)))\/download\/file\/[^/]+$/.test(parsed.pathname) && isDocumentFile(url);
    if (parsed.hostname === 'api.tutorview.net') {
      const file = parsed.searchParams.get('file') ?? '';
      return parsed.pathname === '/api/v1/main/r2_file' && /^[a-zA-Z0-9][a-zA-Z0-9._ -]*$/.test(file) && isDocumentFile(url);
    }
    if (parsed.hostname.endsWith('asbatdigitallibrary.org')) return parsed.pathname === '/api/cloudflare/view' && isDocumentFile(url);
    if (parsed.hostname === 'sharebility.b-cdn.net') return isDocumentFile(url);
    if (parsed.hostname.endsWith('mukalele.net')) return parsed.pathname.startsWith('/sharebility/uploads/') && isDocumentFile(url);
    return (parsed.pathname.startsWith('/wp-content/uploads/') && isDocumentFile(url)) || isLibraryDownloadLink(url);
  } catch { return false; }
}

/** GitHub Pages builds are plain files: the document endpoint does not exist there. */
export function isStaticSite() {
  return import.meta.env['VITE_GITHUB_PAGES'] === 'true'
    || String(import.meta.env['VITE_PUBLIC_SITE_URL'] ?? '').includes('github.io')
    || (typeof window !== 'undefined' && window.location.hostname.endsWith('github.io'));
}

/** Same-origin file access; original-file links and shares keep the source address. */
export function testDocumentPreviewUrl(url: string) {
  return !isStaticSite() && isPreviewProxyTarget(url) ? `${PREVIEW_PROXY_PATH}?url=${encodeURIComponent(url)}` : url;
}

/**
 * Download address with the file name as the last path segment (…/test-document/Notes.pdf?url=…).
 * App wrappers name the saved file from the path, so a name hidden in the query is saved as ".bin".
 */
export function testDocumentDownloadUrl(url: string, filename: string) {
  // Without a server the endpoint answers with a 404 page, so the file's own address is the download.
  if (isStaticSite() || (!isPreviewProxyTarget(url) && !isStoredDocumentUrl(url))) return url;
  let name = filename.replace(/[\\/?#%\x00-\x1f]+/g, '-').replace(/^[.\s-]+/, '').trim();
  const extension = documentExtension(url);
  if (extension && !/\.[a-z0-9]{1,5}$/i.test(name)) name = `${name || 'document'}.${extension}`;
  if (!name) return testDocumentPreviewUrl(url);
  return `${PREVIEW_PROXY_PATH}/${encodeURIComponent(name)}?url=${encodeURIComponent(url)}`;
}

export function dispositionFilename(disposition: string | null) {
  const encoded = disposition?.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
  if (encoded) { try { return decodeURIComponent(encoded.trim()).split(/[\\/]/).pop(); } catch { /* Use plain filename. */ } }
  return disposition?.match(/filename\s*=\s*"([^"]+)"/i)?.[1]?.split(/[\\/]/).pop() ?? disposition?.match(/filename\s*=\s*([^;]+)/i)?.[1]?.trim().split(/[\\/]/).pop();
}

export function documentResponseHeaders(source: string, upstream: Headers, finalUrl = source) {
  const target = new URL(source);
  const final = new URL(finalUrl);
  let pathName = final.pathname.split('/').pop() || 'document';
  try { pathName = decodeURIComponent(pathName); } catch { /* Keep encoded name. */ }
  const filename = target.searchParams.get('key')?.split('/').pop() || dispositionFilename(upstream.get('content-disposition')) || (target.hostname === 'api.tutorview.net' ? target.searchParams.get('file') : null) || (target.hostname === 'exoduspublishers.org' ? target.searchParams.get('id') : null) || pathName;
  const headers = new Headers({ 'Cache-Control': 'public, max-age=3600' });
  for (const name of ['content-type', 'content-length', 'content-range', 'accept-ranges', 'etag', 'last-modified']) {
    const value = upstream.get(name);
    if (value) headers.set(name, value);
  }
  const mime = documentMimeType(filename) ?? documentMimeType(`document.${documentExtension(source)}`);
  headers.set('Content-Type', mime ?? upstream.get('content-type') ?? 'application/octet-stream');
  const safeName = filename.replace(/[^\x20-\x7e]|["\\]/g, '_');
  const encodedName = encodeURIComponent(filename).replace(/['()*]/g, char => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);
  headers.set('Content-Disposition', `inline; filename="${safeName}"; filename*=UTF-8''${encodedName}`);
  headers.set('X-Content-Type-Options', 'nosniff');
  return headers;
}
