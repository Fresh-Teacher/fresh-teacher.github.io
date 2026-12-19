import { expect, it } from 'vitest';
import { documentPlaceholder } from '@/lib/document-placeholder';
import { forgetDocumentFormats, rememberDocumentFormat } from '@/lib/document-delivery-format';
import { documentTypeLabel } from '@/lib/document-formats';
import { orderLibraryDocuments } from '@/lib/library-search';

it('shows only verified formats for stored Google files, never Google branding', () => {
  const url = 'https://drive.google.com/file/d/abc/view';
  expect(documentTypeLabel(url)).toBe('FILE');
  expect(documentPlaceholder(url)).toBeNull();
  rememberDocumentFormat(url, new Headers({ 'content-type': 'application/pdf' }));
  expect(documentTypeLabel(url)).toBe('PDF');
  expect(documentPlaceholder(url)?.url).toMatch(/-pdf.webp$/);
  rememberDocumentFormat(url, new Headers({ 'content-type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }));
  expect(documentTypeLabel(url)).toBe('DOCX');
  expect(documentPlaceholder(url)?.url).toMatch(/-word.webp$/);
  forgetDocumentFormats();
});
it('includes verified stored Google PDFs in the standard PDF filter', () => {
  const google = { title: 'Drive notes', description: '', price: '', pdfUrl: 'https://drive.google.com/file/d/abc/view' };
  const pdf = { title: 'PDF notes', description: '', price: '', pdfUrl: 'https://example.org/notes.pdf' };
  rememberDocumentFormat(google.pdfUrl, new Headers({ 'content-type': 'application/pdf' }));
  expect(orderLibraryDocuments([pdf, google], 'source', 'PDF')).toEqual([pdf, google]);
  expect(documentPlaceholder('https://drive.google.com.evil.example/file/d/abc/view')).toBeNull();
  forgetDocumentFormats();
});

it('uses the uploaded red PDF placeholder', () => {
  expect(documentPlaceholder('https://example.org/lesson.PDF?download=1')?.url).toMatch(/-pdf.webp$/);
});
it('uses the uploaded Word placeholder for both Word formats', () => {
  for (const extension of ['doc', 'docx']) expect(documentPlaceholder(`https://example.org/lesson.${extension}`)?.url).toMatch(/-word.webp$/);
});
it('uses the uploaded Excel placeholder for both Excel formats', () => {
  for (const extension of ['xls', 'xlsx']) expect(documentPlaceholder(`https://example.org/lesson.${extension}`)?.url).toMatch(/-excel.webp$/);
});
it('uses the uploaded PowerPoint placeholder for presentations and slideshows', () => {
  for (const extension of ['ppt', 'pptx', 'pps', 'ppsx']) expect(documentPlaceholder(`https://example.org/lesson.${extension}`)?.url).toMatch(/-powerpoint.webp$/);
});
it('retains a generic fallback for other formats', () => {
  expect(documentPlaceholder('https://example.org/lesson.txt')?.url).toMatch(/-txt.webp$/);
  expect(documentPlaceholder('https://example.org/lesson.rtf')?.url).toMatch(/-rtf.png$/);
});
it('uses the zipped-folder placeholder for compressed files', () => {
  for (const extension of ['zip', 'rar', '7z', 'tar', 'gz']) expect(documentPlaceholder(`https://example.org/notes.${extension}`)?.url).toMatch(/-archive.webp$/);
});
