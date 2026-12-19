import { dispositionFilename, testDocumentDownloadUrl, testDocumentPreviewUrl } from './test-document-proxy';
import { googleDocument } from './google-documents';
import { documentExtension, documentMimeType } from './document-formats';
import { downloadLink, needsDirectDownloadLink } from './download-file';
import { isCloudflareOnlyDocument, resolveDocumentUrl } from './cloudflare-documents';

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

// Saves the whole file, not single pages. Google handles its own download/permission prompts.
export async function downloadFile(fileUrl: string, preferCloudflare = true): Promise<boolean> {
  const deliveryUrl = preferCloudflare ? await resolveDocumentUrl(fileUrl) : fileUrl;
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
  const direct = needsDirectDownloadLink();
  const address = testDocumentPreviewUrl(deliveryUrl);
  let response: Response;
  try {
    response = await fetch(address);
  } catch {
    if (deliveryUrl !== fileUrl) return isCloudflareOnlyDocument(fileUrl) ? false : downloadFile(fileUrl, false);
    // The app can still fetch a file this page is not allowed to read, so give it the original address.
    if (!direct || !/^https?:/i.test(fileUrl)) return false;
    downloadLink(fileUrl, downloadFileName(fileUrl).split('?')[0] || 'document');
    return true;
  }
  try {
    if (!response.ok || /text\/html|application\/json/i.test(response.headers?.get('content-type') ?? '')) {
      if (deliveryUrl !== fileUrl) return isCloudflareOnlyDocument(fileUrl) ? false : downloadFile(fileUrl, false);
      throw new Error('File unavailable');
    }
    const filename = dispositionFilename(response.headers?.get('content-disposition') ?? null) || downloadFileName(fileUrl).split('?')[0] || 'document';
    if (direct) {
      // Only the headers were needed to check the file; the app downloads it from the address itself.
      void response.body?.cancel().catch(() => undefined);
      // The app names the saved file from the address path, so the name goes there. A stored copy's
      // address ends in a code, so the app is given the named address of the original instead.
      const named = testDocumentDownloadUrl(deliveryUrl, filename);
      const namedPath = named !== deliveryUrl || documentExtension(deliveryUrl) !== '';
      downloadLink(namedPath ? named : deliveryUrl, filename);
      return true;
    }
    const original = await response.blob();
    const mime = documentMimeType(filename);
    const blob = mime ? new Blob([original], { type: mime }) : original;
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 60000);
    return true;
  } catch {
    if (deliveryUrl !== fileUrl) return isCloudflareOnlyDocument(fileUrl) ? false : downloadFile(fileUrl, false);
    return false;
  }
}
