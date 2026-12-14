import { documentExtension, documentMimeType, isDocumentFile } from './document-formats';
import { isLibraryDownloadLink } from './library-download-links';
export { isLibraryDownloadLink } from './library-download-links';

// Public library files that need same-origin access for readers and downloads.
export const PREVIEW_PROXY_HOSTS = new Set(['www.asbatdigitallibrary.org', 'asbatdigitallibrary.org', 'sharebility.b-cdn.net', 'sharebility.net', 'www.sharebility.net', 'mukalele.net', 'www.mukalele.net', 'exoticnotes.com', 'api.tutorview.net', 'teacher.ac']);
export const PREVIEW_PROXY_PATH = '/api/public/test-document';
// Static hosts (GitHub Pages) have no server, so they reach the proxy on the hosted app's origin.
export const DOCUMENT_PROXY_ORIGIN = String(import.meta.env['VITE_DOCUMENT_PROXY_ORIGIN'] || import.meta.env['VITE_MOVIE_DATA_ORIGIN'] || '').replace(/\/+$/, '');

export function isPreviewProxyTarget(url: string) {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' || !PREVIEW_PROXY_HOSTS.has(parsed.hostname) || parsed.username || parsed.password || parsed.port) return false;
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

/** Same-origin file access; original-file links and shares keep the source address. */
export function testDocumentPreviewUrl(url: string) {
  return isPreviewProxyTarget(url) ? `${DOCUMENT_PROXY_ORIGIN}${PREVIEW_PROXY_PATH}?url=${encodeURIComponent(url)}` : url;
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
  const filename = target.searchParams.get('key')?.split('/').pop() || dispositionFilename(upstream.get('content-disposition')) || (target.hostname === 'api.tutorview.net' ? target.searchParams.get('file') : null) || pathName;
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
