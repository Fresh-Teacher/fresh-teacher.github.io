import { resolveDocumentUrl } from './cloudflare-documents';
import { convertedPdfUrl } from './converted-documents';
import { documentExtension } from './document-formats';
import { responseDocumentExtension, storedDocumentExtension } from './document-delivery-format';
import { testDocumentPreviewUrl } from './test-document-proxy';
import { ensurePdfJs } from './pdf-thumbs';
import { resourceTitle, type ResourceRecord } from './resources';

/** Only the document pages enter this same-origin print view, not the site or reader controls. */
export async function printDocument(item: ResourceRecord, preview: Window) {
  const doc = preview.document;
  doc.title = resourceTitle(item);
  const status = doc.createElement('p');
  status.setAttribute('role', 'status');
  status.textContent = 'Preparing document for printing…';
  doc.body.replaceChildren(status);
  const converted = convertedPdfUrl(item.pdfUrl);
  const delivery = await resolveDocumentUrl(converted ?? item.pdfUrl);
  const url = testDocumentPreviewUrl(delivery);
  let format = converted ? 'pdf' : storedDocumentExtension(item.pdfUrl) || documentExtension(item.pdfUrl);
  if (!format) {
    const response = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error('This document could not be loaded for printing.');
    format = responseDocumentExtension(response.headers);
  }
  if (format !== 'pdf') throw new Error('Direct printing is available for PDFs. Open this file in a compatible app to print it; ZIP folders cannot be printed.');
  const lib = await ensurePdfJs();
  const pdf = await lib.getDocument({ url }).promise.catch(() => {
    throw new Error('This PDF could not be prepared for printing. It may be missing, damaged, password-protected or temporarily unavailable.');
  });
  try {
    const permissions = await pdf.getPermissions?.();
    if (permissions && !permissions.includes(4) && !permissions.includes(2048)) throw new Error('The owner has disabled printing for this PDF.');
    if (!pdf.numPages) throw new Error('This PDF has no printable pages.');
    const style = doc.createElement('style');
    style.textContent = 'body{margin:0;background:#eee}canvas{display:block;max-width:100%;height:auto;margin:0 auto 12px;background:white}button,p{margin:16px} @media print{@page{margin:0}body{background:white}button,p{display:none}canvas{width:100%;margin:0;break-after:page;break-inside:avoid}canvas:last-child{break-after:auto}}';
    doc.head.append(style);
    for (let index = 1; index <= pdf.numPages; index++) {
      if (preview.closed) throw new Error('Print preview closed.');
      status.textContent = `Preparing page ${index} of ${pdf.numPages}…`;
      const page = await pdf.getPage(index);
      const base = page.getViewport({ scale: 1 });
      const pageName = `pdf-page-${index}`;
      // Match each source page's paper size, including mixed portrait/landscape PDFs.
      style.textContent += ` @page ${pageName}{size:${base.width}pt ${base.height}pt;margin:0} @media print{.${pageName}{page:${pageName};width:${base.width}pt;height:${base.height - 0.5}pt;max-width:none}}`;
      // Bound the size of each page while keeping text readable in the print view.
      const viewport = page.getViewport({ scale: Math.min(2, 2000 / Math.max(base.width, base.height)) });
      const canvas = doc.createElement('canvas');
      canvas.className = pageName;
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      canvas.setAttribute('aria-label', `Page ${index}`);
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Your browser cannot prepare this PDF for printing.');
      await page.render({ canvasContext: context, viewport }).promise;
      doc.body.append(canvas);
    }
    status.textContent = 'Print preview ready. If no print dialog appears, use the Print button below. On phones, printing depends on your browser and available print service.';
    const button = doc.createElement('button');
    button.textContent = 'Print';
    button.onclick = () => { preview.focus(); preview.print(); };
    status.after(button);
    preview.focus();
    preview.print();
  } finally { pdf.destroy?.(); }
}