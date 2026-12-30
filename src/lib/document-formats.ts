import { storedDocumentExtension } from './document-delivery-format';
import { googleDocument } from './google-documents';
import { isExodusPdfLink, isLibraryDownloadLink } from './library-download-links';

// Compressed folders are listed alongside documents and open as downloads.
export const archiveExtensions = ['zip', 'rar', '7z', 'tar', 'gz', 'tgz', 'bz2', 'xz', 'zipx'];
const documentExtensions = new Set(['pdf', 'doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx', 'pps', 'ppsx', 'odt', 'ods', 'odp', 'rtf', 'txt', ...archiveExtensions]);

// Shared by streamed responses and browser downloads; never trust a provider's PDF label.
const documentMimeTypes: Record<string, string> = {
  pdf: 'application/pdf', doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ppt: 'application/vnd.ms-powerpoint', pps: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  ppsx: 'application/vnd.openxmlformats-officedocument.presentationml.slideshow',
  xls: 'application/vnd.ms-excel', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  odt: 'application/vnd.oasis.opendocument.text', ods: 'application/vnd.oasis.opendocument.spreadsheet',
  odp: 'application/vnd.oasis.opendocument.presentation', rtf: 'application/rtf', txt: 'text/plain',
  zip: 'application/zip', zipx: 'application/zip', rar: 'application/vnd.rar', '7z': 'application/x-7z-compressed',
  tar: 'application/x-tar', gz: 'application/gzip', tgz: 'application/gzip', bz2: 'application/x-bzip2', xz: 'application/x-xz',
};

export function documentMimeType(filename: string) {
  const extension = filename.match(/\.([a-z0-9]+)$/i)?.[1]?.toLowerCase() ?? '';
  return documentMimeTypes[extension];
}

export function documentExtension(url: string) {
  if (isExodusPdfLink(url)) return 'pdf';
  try {
    const parsed = new URL(url);
    if (!['https:', 'http:'].includes(parsed.protocol)) return '';
    const extension = parsed.pathname.match(/\.([a-z0-9]+)$/i)?.[1]?.toLowerCase() ?? '';
    if (documentExtensions.has(extension)) return extension;
    // Library storage links name the file in a "key" query value (…/view?key=name.pdf).
    const keyed = parsed.searchParams.get('key')?.match(/\.([a-z0-9]+)$/i)?.[1]?.toLowerCase() ?? '';
    if (documentExtensions.has(keyed)) return keyed;
    // TutorView's public download endpoint stores its filename in the file query.
    if (parsed.hostname === 'api.tutorview.net' && parsed.pathname === '/api/v1/main/r2_file') {
      const file = parsed.searchParams.get('file')?.match(/\.([a-z0-9]+)$/i)?.[1]?.toLowerCase() ?? '';
      if (documentExtensions.has(file)) return file;
    }
    // Some captured filenames contain literal # characters; preserve those source records.
    return url.split('?')[0]?.match(/\.([a-z0-9]+)$/i)?.[1]?.toLowerCase() ?? extension;
  } catch { return ''; }
}

export function isDocumentFile(url: string) {
  return documentExtensions.has(documentExtension(url)) || googleDocument(url) !== null;
}

/** Provider-aware display/filter type, separate from downloadable file extensions. */
export function documentTypeLabel(url: string) {
  return (storedDocumentExtension(url) || documentExtension(url)).toUpperCase() || 'FILE';
}

/** Marker the thumbnail pipeline stamps on records whose source file returned 404. */
export const BROKEN_THUMB_URL = '/thumbs/broken-link.webp';
/** Marker for live PDFs the pipeline could not render because they are password-protected. */
export const LOCKED_THUMB_URL = '/thumbs/locked-pdf.webp';

/**
 * Every real document file is listed, including missing and locked ones, so problems
 * stay visible in the library (missing files show the broken cover, locked ones the lock cover).
 */
export function isVisibleDocument(item: { pdfUrl: string; thumbUrl?: string }) {
  return isDocumentFile(item.pdfUrl) || isLibraryDownloadLink(item.pdfUrl);
}
