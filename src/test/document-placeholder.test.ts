import { expect, it } from 'vitest';
import { documentPlaceholder } from '@/lib/document-placeholder';
import googleDrive from '@/assets/google-drive.webp.asset.json';
import { documentTypeLabel } from '@/lib/document-formats';
import { orderLibraryDocuments } from '@/lib/library-search';

it('uses the owner’s Google Drive thumbnail for Drive, Docs, and usercontent links', () => {
  for (const url of ['https://drive.google.com/uc?id=abc&export=download', 'https://docs.google.com/document/d/abc/edit', 'https://drive.usercontent.google.com/download?id=abc']) {
    expect(documentPlaceholder(url)?.url).toBe(googleDrive.url);
    expect(documentTypeLabel(url)).toBe('Google Drive');
  }
});
it('filters Google Drive separately from ordinary files in global search', () => {
  const google = { title: 'Drive notes', description: '', price: '', pdfUrl: 'https://drive.google.com/file/d/abc/view' };
  const pdf = { title: 'PDF notes', description: '', price: '', pdfUrl: 'https://example.org/notes.pdf' };
  expect(orderLibraryDocuments([pdf, google], 'source', 'Google Drive')).toEqual([google]);
  expect(orderLibraryDocuments([pdf, google], 'source', 'PDF')).toEqual([pdf]);
  expect(documentPlaceholder('https://drive.google.com.evil.example/file/d/abc/view')).toBeNull();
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
