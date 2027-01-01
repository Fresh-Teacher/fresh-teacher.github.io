import { describe, expect, it, vi } from 'vitest';
import { documentResponseHeaders, isPreviewProxyTarget, testDocumentDownloadUrl, testDocumentPreviewUrl } from '@/lib/test-document-proxy';
import { documentViewer } from '@/lib/document-viewer';

const asbat = 'https://www.asbatdigitallibrary.org/api/cloudflare/view?key=abc-NOTES.pdf';
describe('test document proxy', () => {
  it.each(['pdf', 'docx', 'zip'])('supports Teacher.ac public %s uploads', extension => {
    const source = `https://teacher.ac/wp-content/uploads/2023/06/Notes.${extension}`;
    expect(isPreviewProxyTarget(source)).toBe(true);
    expect(testDocumentPreviewUrl(source)).toBe(`/api/public/test-document?url=${encodeURIComponent(source)}`);
  });
  it.each([
    'http://teacher.ac/wp-content/uploads/a.pdf',
    'https://www.teacher.ac/wp-content/uploads/a.pdf',
    'https://teacher.ac.evil.example/wp-content/uploads/a.pdf',
    'https://teacher.ac:443/wp-content/uploads/a.pdf',
    'https://teacher.ac:444/wp-content/uploads/a.pdf',
    'https://user:pass@teacher.ac/wp-content/uploads/a.pdf',
    'https://teacher.ac/private/a.pdf',
    'https://teacher.ac/wp-content/uploads/a.html?key=a.pdf',
    'https://teacher.ac/wp-content/uploads/%2e%2e%2fprivate/a.pdf',
    'https://teacher.ac/wp-content/uploads/a%00.pdf',
    'https://teacher.ac/wp-content/uploads/%5cprivate/a.pdf',
  ])('rejects unsafe Teacher.ac URLs: %s', source => {
    expect(isPreviewProxyTarget(source)).toBe(false);
  });
  it.each([
    'https://exoticnotes.com/books/download/file/a.pdf',
    'https://exoticnotes.com/notes/primary/download/file/a.docx',
    'https://exoticnotes.com/papers/secondary/a-level/download/file/a.pdf',
    'https://exoticnotes.com/schemes-of-work/nursery/download/file/a.zip',
    'https://api.tutorview.net/api/v1/main/r2_file?file=abc-2026.pdf&cat=pdf',
  ])('supports the new public library files: %s', source => {
    expect(isPreviewProxyTarget(source)).toBe(true);
    expect(testDocumentPreviewUrl(source)).toContain('/api/public/test-document?url=');
  });
  it.each([
    'https://exoticnotes.com/admin/a.pdf',
    'https://exoticnotes.com/books/download/file/a.html',
    'https://exoticnotes.com.evil.example/books/download/file/a.pdf',
    'https://api.tutorview.net/admin?file=a.pdf',
    'https://api.tutorview.net/api/v1/main/r2_file?file=../../secret.pdf',
    'https://api.tutorview.net/api/v1/main/r2_file?file=https://evil.example/a.pdf',
    'https://api.tutorview.net/api/v1/main/r2_file?file=a.html',
    'https://user:pass@api.tutorview.net/api/v1/main/r2_file?file=a.pdf',
  ])('rejects unsafe new-library targets: %s', source => {
    expect(isPreviewProxyTarget(source)).toBe(false);
  });
  it('recognises TutorView query filenames and keeps the upstream original name', () => {
    const source = 'https://api.tutorview.net/api/v1/main/r2_file?file=storage.pdf&cat=pdf';
    expect(documentViewer(source).kind).toBe('pdf');
    const headers = documentResponseHeaders(source, new Headers({ 'content-disposition': 'attachment; filename="Primary Notes.pdf"' }));
    expect(headers.get('content-disposition')).toContain('filename="Primary Notes.pdf"');
    expect(headers.get('content-type')).toBe('application/pdf');
    expect(documentResponseHeaders(source, new Headers()).get('content-disposition')).toContain('filename="storage.pdf"');
  });
  it('routes Asbat PDFs through the proxy', () => { expect(testDocumentPreviewUrl(asbat)).toBe(`/api/public/test-document?url=${encodeURIComponent(asbat)}`); });
  it('rejects other hosts, paths and non-document keys', () => {
    expect(isPreviewProxyTarget('https://evil.example/api/cloudflare/view?key=a.pdf')).toBe(false);
    expect(isPreviewProxyTarget('https://www.asbatdigitallibrary.org/admin?key=a.pdf')).toBe(false);
    expect(isPreviewProxyTarget('https://www.asbatdigitallibrary.org/api/cloudflare/view?key=a.html')).toBe(false);
    expect(isPreviewProxyTarget('http://www.asbatdigitallibrary.org/api/cloudflare/view?key=a.pdf')).toBe(false);
  });
  it('leaves other links unchanged', () => { expect(testDocumentPreviewUrl('https://x.org/a.pdf')).toBe('https://x.org/a.pdf'); });
  it.each(['docx', 'zip', 'rar'])('allows public Asbat %s downloads', extension => {
    expect(isPreviewProxyTarget(asbat.replace('pdf', extension))).toBe(true);
  });
  it('offers original file access instead of an unreliable Asbat Office iframe', () => {
    const source = asbat.replace('pdf', 'docx');
    expect(documentViewer(source)).toEqual({ kind: 'download', format: 'DOCX' });
  });
  it.each([
    ['pptx', 'application/vnd.openxmlformats-officedocument.presentationml.presentation'],
    ['docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
    ['xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
    ['zip', 'application/zip'], ['pdf', 'application/pdf'],
  ])('corrects %s response headers while preserving range metadata', (extension, mime) => {
    const headers = documentResponseHeaders(`https://www.asbatdigitallibrary.org/api/cloudflare/view?key=folder%2FMy%20Notes.${extension}`, new Headers({ 'content-type': 'application/pdf', 'content-range': 'bytes 0-3/10', 'content-length': '4' }));
    expect(headers.get('content-type')).toBe(mime);
    expect(headers.get('content-disposition')).toContain(`filename="My Notes.${extension}"`);
    expect(headers.get('content-range')).toBe('bytes 0-3/10');
    expect(headers.get('content-length')).toBe('4');
  });
  it('sanitizes header filenames and preserves Unicode in the encoded name', () => {
    const headers = documentResponseHeaders(asbat.replace('abc-NOTES.pdf', encodeURIComponent('é "notes"\r\n.pptx')), new Headers());
    expect(headers.get('content-disposition')).toContain('filename="_ _notes___.pptx"');
    expect(headers.get('content-disposition')).toContain("filename*=UTF-8''%C3%A9%20%22notes%22%0D%0A.pptx");
  });
  it('keeps supported non-Asbat Office previews', () => {
    expect(documentViewer('https://fresh-teacher.github.io/Notes.pptx').kind).toBe('office');
    expect(documentViewer(asbat).kind).toBe('pdf');
  });
  it.each([
    'https://sharebility.b-cdn.net/My%20Resources/notes.pdf',
    'https://www.mukalele.net/sharebility/uploads/notes.docx',
    'https://mukalele.net/sharebility/uploads/notes.zip',
    'https://sharebility.net/wp-content/uploads/2021/notes.pdf',
    'https://sharebility.net/download/lesson-notes/?wpdmdl=31230',
  ])('gives public library files same-origin access: %s', source => {
    expect(isPreviewProxyTarget(source)).toBe(true);
    expect(testDocumentPreviewUrl(source)).toContain('/api/public/test-document?url=');
  });
  it.each([
    'https://sharebility.net/admin?wpdmdl=123',
    'https://sharebility.net/download/notes/?wpdmdl=abc',
    'https://www.mukalele.net/private/notes.pdf',
    'https://sharebility.b-cdn.net/script.html',
    'https://sharebility.net.evil.example/download/notes/?wpdmdl=123',
    'https://user:pass@sharebility.b-cdn.net/notes.pdf',
    'https://sharebility.b-cdn.net:444/notes.pdf',
    'https://127.0.0.1/notes.pdf',
  ])('rejects unsafe library targets and redirects: %s', source => {
    expect(isPreviewProxyTarget(source)).toBe(false);
  });
  it('uses redirected file metadata for extensionless downloads', () => {
    const source = 'https://sharebility.net/download/lesson-notes/?wpdmdl=123';
    const headers = documentResponseHeaders(source, new Headers({ 'content-type': 'application/pdf' }), 'https://www.mukalele.net/sharebility/uploads/Original%20Notes.docx');
    expect(headers.get('content-type')).toBe('application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    expect(headers.get('content-disposition')).toContain('filename="Original Notes.docx"');
    expect(documentViewer(source).kind).toBe('library');
  });
  it('preserves upstream encoded original filenames', () => {
    const headers = documentResponseHeaders('https://sharebility.net/download/notes/?wpdmdl=123', new Headers({ 'content-disposition': "attachment; filename*=UTF-8''Original%20Notes.pptx", 'content-type': 'application/pdf' }));
    expect(headers.get('content-disposition')).toContain('filename="Original Notes.pptx"');
    expect(headers.get('content-type')).toBe('application/vnd.openxmlformats-officedocument.presentationml.presentation');
  });
  it.each(['https://sharebility.b-cdn.net/notes.docx', 'https://www.mukalele.net/sharebility/uploads/notes.docx'])('offers working original file controls for %s', source => {
    expect(documentViewer(source)).toEqual({ kind: 'download', format: 'DOCX' });
  });
});

describe('named download address', () => {
  const asbatFile = 'https://www.asbatdigitallibrary.org/api/cloudflare/view?key=folder%2FP3%20MTC.docx';
  it('puts the file name before the query', () => {
    expect(testDocumentDownloadUrl(asbatFile, 'P3 MTC.docx')).toBe(`/api/public/test-document/P3%20MTC.docx?url=${encodeURIComponent(asbatFile)}`);
  });
  it('adds the missing file type and keeps the name to one path segment', () => {
    expect(testDocumentDownloadUrl(asbatFile, 'a/b?c')).toBe(`/api/public/test-document/a-b-c.docx?url=${encodeURIComponent(asbatFile)}`);
  });
  it.each([asbatFile, 'https://pub-4ab2914c29a241a28534647438d7d180.r2.dev/docs/f48b79b35e9f922632ca.pdf'])('hands out the file address itself on the static site: %s', source => {
    vi.stubEnv('VITE_PUBLIC_SITE_URL', 'https://freshteachers.technology');
    vi.stubEnv('VITE_GITHUB_PAGES', 'true');
    try { expect(testDocumentDownloadUrl(source, 'P7 SST.pdf')).toBe(source); expect(testDocumentPreviewUrl(source)).toBe(source); }
    finally { vi.unstubAllEnvs(); }
  });
  it('leaves files that already have their own address alone', () => {
    expect(testDocumentDownloadUrl('https://fresh-teacher.github.io/p6/P.6-SST.pdf', 'P.6-SST.pdf')).toBe('https://fresh-teacher.github.io/p6/P.6-SST.pdf');
  });
});
