/** Verified formats for extensionless stored documents; never infer Word/PDF from a title. */
const formats = new Map<string, string>();
const mimeExtensions: Record<string, string> = {
  'application/pdf': 'pdf',
  'application/msword': 'doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/vnd.ms-excel': 'xls',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
  'application/vnd.ms-powerpoint': 'ppt',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'pptx',
};
export function responseDocumentExtension(headers: Headers | undefined) {
  return mimeExtensions[headers?.get('content-type')?.split(';')[0]?.trim().toLowerCase() ?? ''] ?? '';
}
export function rememberDocumentFormat(source: string, headers: Headers | undefined) {
  const format = responseDocumentExtension(headers);
  if (format && typeof window !== 'undefined') {
    if (formats.size >= 500) formats.clear();
    formats.set(source, format);
  }
  return format;
}
export function storedDocumentExtension(source: string) { return formats.get(source) ?? ''; }
export function forgetDocumentFormats() { formats.clear(); }
