import { responseDocumentExtension, storedDocumentExtension } from './document-delivery-format';
import { dispositionFilename, isPreviewProxyTarget, isStaticSite, testDocumentDownloadUrl, testDocumentPreviewUrl } from './test-document-proxy';
import { googleDocument } from './google-documents';
import { documentExtension } from './document-formats';
import { downloadLink } from './download-file';
import { resolveDocumentUrl } from './cloudflare-documents';

export function downloadFileName(fileUrl: string) {
  try {
    const parsed = new URL(fileUrl, window.location.origin);
    const source = parsed.searchParams.get('url');
    if ((parsed.pathname === '/api/public/test-document' || parsed.pathname.startsWith('/api/public/test-document/')) && source) return downloadFileName(source);
    const key = parsed.searchParams.get('key');
    if (key) return key.split('/').pop() || 'document';
    if (parsed.hostname === 'api.tutorview.net' && parsed.pathname === '/api/v1/main/r2_file') {
      return parsed.searchParams.get('file')?.split('/').pop() || 'document';
    }
  } catch { /* Preserve legacy filenames, including literal hash characters. */ }
  return decodeURIComponent(fileUrl.split('/').pop() ?? '') || 'document';
}

// Saves the whole file through its web address. Google handles its own download/permission prompts.
export async function downloadFile(fileUrl: string, preferCloudflare = true, title?: string, checkAvailability = false) {
  const deliveryUrl = preferCloudflare ? await resolveDocumentUrl(fileUrl, undefined, checkAvailability ? 2000 : 8000) : fileUrl;
  const google = googleDocument(deliveryUrl);
  if (google) {
    const anchor = document.createElement('a');
    anchor.href = google.downloadUrl;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    return true;
  }
  const googleSource = googleDocument(fileUrl);
  const cleanTitle = title?.replace(/[\\/:*?"<>|\x00-\x1f]+/g, ' ').replace(/\.(pdf|docx?|pptx?|xlsx?)$/i, '').trim() || 'Document';
  const sourceName = downloadFileName(fileUrl).split('?')[0] || 'document';
  const extension = documentExtension(deliveryUrl) || documentExtension(fileUrl) || storedDocumentExtension(fileUrl);
  let filename = googleSource || sourceName === 'document'
    ? `${cleanTitle}${extension ? `.${extension}` : ''}`
    : sourceName;

  // Extensionless library addresses can reveal their real filename through a cheap header request.
  // The file itself is never buffered; a failed metadata request still leaves a direct download link.
  if (!isStaticSite() && !/\.[a-z0-9]{1,5}$/i.test(filename) && isPreviewProxyTarget(deliveryUrl)) {
    try {
      const response = await fetch(testDocumentPreviewUrl(deliveryUrl), { method: 'HEAD', signal: AbortSignal.timeout(2000) });
      if (response.ok && !/text\/html|application\/json/i.test(response.headers.get('content-type') ?? '')) {
        const format = responseDocumentExtension(response.headers) || documentExtension(fileUrl);
        filename = dispositionFilename(response.headers.get('content-disposition'))
          || (format ? `${filename}.${format}` : filename);
      }
    } catch { /* Keep the direct address and its fallback name. */ }
  }

  const address = testDocumentDownloadUrl(deliveryUrl, filename);
  if (checkAvailability && !await downloadAvailable(address)) return false;
  downloadLink(address, filename);
  return true;
}

/** Only explicit missing/server-error responses reject a handoff. CORS, permissions,
 * unsupported HEAD requests and slow hosts leave the browser in charge. No file body is fetched. */
export async function downloadAvailable(address: string) {
  try {
    const response = await fetch(address, { method: 'HEAD', signal: AbortSignal.timeout(2000) });
    if (response.status === 404 || response.status === 410 || response.status >= 500) return false;
    return !(response.ok && /text\/html|application\/json/i.test(response.headers.get('content-type') ?? ''));
  } catch { return true; }
}
