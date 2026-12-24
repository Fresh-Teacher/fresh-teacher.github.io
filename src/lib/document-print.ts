import { isStoredDocumentUrl, resolveDocumentUrl } from './cloudflare-documents';
import { convertedPdfUrl } from './converted-documents';
import { documentExtension } from './document-formats';
import { responseDocumentExtension, storedDocumentExtension } from './document-delivery-format';
import { PREVIEW_PROXY_PATH, testDocumentPreviewUrl } from './test-document-proxy';
import { resourceTitle, type ResourceRecord } from './resources';

export function openPrintPdf(url: string) {
  const link = document.createElement('a');
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  document.body.append(link);
  link.click();
  link.remove();
}

/** Let the built-in PDF viewer handle page ranges, paper sizes and PDF permissions. */
export async function printPdf(source: string, title: string) {
  let url = testDocumentPreviewUrl(source);
  // Stored files already pass the document endpoint's allowlist. Pages has no endpoint.
  if (isStoredDocumentUrl(source) && !window.location.hostname.endsWith('github.io')) {
    url = `${PREVIEW_PROXY_PATH}?url=${encodeURIComponent(source)}`;
  }
  const sameOrigin = new URL(url, window.location.href).origin === window.location.origin;
  // Phone PDF viewers and cross-origin frames cannot reliably expose window.print().
  if (!sameOrigin || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) {
    openPrintPdf(url);
    return { url, dialogRequested: false };
  }
  document.querySelector('[data-document-print]')?.remove();
  const frame = document.createElement('iframe');
  frame.dataset['documentPrint'] = 'true';
  frame.title = `Print ${title}`;
  frame.style.cssText = 'position:fixed;left:-10000px;top:0;width:1px;height:1px;border:0';
  // Do not use display:none: some native PDF engines won't load or print it.
  return new Promise<{ url: string; dialogRequested: boolean }>(resolve => {
    let finished = false;
    const finish = (dialogRequested: boolean) => {
      if (finished) return;
      finished = true;
      window.clearTimeout(timer);
      if (!dialogRequested) { frame.remove(); openPrintPdf(url); }
      resolve({ url, dialogRequested });
    };
    const timer = window.setTimeout(() => finish(false), 15000);
    frame.onload = () => {
      try {
        const viewer = frame.contentWindow;
        if (!viewer) { finish(false); return; }
        viewer.addEventListener('afterprint', () => frame.remove(), { once: true });
        viewer.focus();
        viewer.print();
        finish(true);
      } catch { finish(false); }
    };
    frame.onerror = () => finish(false);
    frame.src = url;
    document.body.append(frame);
  });
}

export async function printDocument(item: ResourceRecord) {
  const converted = convertedPdfUrl(item.pdfUrl);
  const delivery = await resolveDocumentUrl(converted ?? item.pdfUrl);
  let format = converted ? 'pdf' : storedDocumentExtension(item.pdfUrl) || documentExtension(item.pdfUrl);
  if (!format) {
    const response = await fetch(testDocumentPreviewUrl(delivery), { method: 'HEAD', signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error('This document could not be loaded for printing.');
    format = responseDocumentExtension(response.headers);
  }
  if (format !== 'pdf') throw new Error('Direct printing is available for PDFs. Open this file in a compatible app to print it; ZIP folders cannot be printed.');
  return printPdf(delivery, resourceTitle(item));
}
