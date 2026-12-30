import { documentExtension } from './document-formats';
import { convertedPdfUrl } from './converted-documents';
import { isLibraryDownloadLink, isPreviewProxyTarget, testDocumentPreviewUrl } from './test-document-proxy';
import { youtubeLesson } from './youtube-links';
import { googleDocument } from './google-documents';

export function documentViewer(url: string, deliveryUrl = url) {
  let parsed: URL;
  try { parsed = new URL(url); } catch { return { kind: 'unsupported' as const }; }
  if (!['https:', 'http:'].includes(parsed.protocol)) return { kind: 'unsupported' as const };
  const google = googleDocument(url);
  if (google) return deliveryUrl === url
    ? { kind: 'google' as const, src: google.previewUrl }
    : { kind: 'library' as const, src: deliveryUrl };
  const video = youtubeLesson(url);
  if (video) return { kind: 'video' as const, src: video.embedUrl, watchUrl: video.watchUrl };
  if (isLibraryDownloadLink(url)) return { kind: 'library' as const, src: testDocumentPreviewUrl(deliveryUrl) };
  const extension = documentExtension(url);
  if (extension === 'pdf') return { kind: 'pdf' as const, src: testDocumentPreviewUrl(deliveryUrl) };
  const converted = convertedPdfUrl(url);
  if (converted) return { kind: 'pdf' as const, src: converted };
  if (isPreviewProxyTarget(url)) return { kind: 'download' as const, format: extension.toUpperCase() };
  if (['doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx', 'pps', 'ppsx', 'odt', 'ods', 'odp', 'rtf'].includes(extension ?? '')) {
    // Only public source catalog URLs are passed to third-party viewers.
    const rawFreshTeacher = parsed.hostname === 'raw.githubusercontent.com' && parsed.pathname.startsWith('/Fresh-Teacher/');
    if (parsed.hostname !== 'fresh-teacher.github.io' && !rawFreshTeacher && !isPreviewProxyTarget(url)) return { kind: 'unsupported' as const };
    const office = ['doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx', 'pps', 'ppsx'].includes(extension ?? '');
    return { kind: 'office' as const, src: office ? `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(deliveryUrl)}` : `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(deliveryUrl)}` };
  }
  if (['png', 'jpg', 'jpeg', 'gif', 'webp'].includes(extension ?? '')) return { kind: 'image' as const, src: url };
  if (['txt', 'csv'].includes(extension ?? '')) return { kind: 'text' as const, src: url };
  return { kind: 'unsupported' as const };
}