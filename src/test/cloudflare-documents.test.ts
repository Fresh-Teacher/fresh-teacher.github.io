import { describe, expect, it, vi } from 'vitest';
import { cloudflareDocumentUrl, resolveDocumentUrl, verifiedDocumentUrl } from '@/lib/cloudflare-documents';

const github = 'https://raw.githubusercontent.com/Fresh-Teacher/p7-science-past-papers/HEAD/BUKOMANSIMBI%20MOCK%20SCI.pdf';
const asbat = 'https://www.asbatdigitallibrary.org/api/cloudflare/view?key=43ff3711-4b24-4380-a735-008d3d6bee5f-UCE-MATH-WAKISSHA-MOCK-2026.pdf';
const drive = 'https://drive.google.com/file/d/1ABC/view?usp=sharing';

describe('Cloudflare catalogue documents', () => {
  it('matches the uploaded GitHub document key', () => {
    expect(cloudflareDocumentUrl(github)).toBe('https://pub-4ab2914c29a241a28534647438d7d180.r2.dev/docs/00006a9c480bbb306a77.pdf');
  });
  it('matches ASBAT query extensions and extensionless Google Drive keys', () => {
    expect(cloudflareDocumentUrl(asbat)).toBe('https://pub-4ab2914c29a241a28534647438d7d180.r2.dev/docs/00000f6b852248c19d29.pdf');
    expect(cloudflareDocumentUrl(drive)).toBe('https://pub-4ab2914c29a241a28534647438d7d180.r2.dev/docs/4fa517196bfdca2ba79d');
  });
  it('does not migrate unrelated sources or another GitHub owner', () => {
    expect(cloudflareDocumentUrl('https://example.org/notes.pdf')).toBeNull();
    expect(cloudflareDocumentUrl('https://raw.githubusercontent.com/Another/repository/HEAD/notes.pdf')).toBeNull();
  });
  it('uses Cloudflare when the stored document exists', async () => {
    const fetcher = vi.fn(async () => new Response(null, { status: 200 }));
    await expect(resolveDocumentUrl(github, fetcher as unknown as typeof fetch)).resolves.toBe(cloudflareDocumentUrl(github));
  });
  it('silently retains the source when storage is missing or unavailable', async () => {
    const source = 'https://exoticnotes.com/incomplete-notes.pdf';
    const missing = vi.fn(async () => new Response(null, { status: 404 }));
    await expect(resolveDocumentUrl(source, missing as unknown as typeof fetch)).resolves.toBe(source);
    const unavailable = vi.fn(async () => { throw new Error('offline'); });
    await expect(resolveDocumentUrl(source, unavailable as unknown as typeof fetch)).resolves.toBe(source);
  });
  it.each([
    github, asbat, drive,
    'https://api.tutorview.net/api/v1/main/r2_file?file=Notes.pdf',
    'https://tutorview.net/notes.pdf',
    'https://www.mukalele.net/notes.pdf',
    'https://teacher.ac/notes.pdf',
    'https://sharebility.b-cdn.net/notes.pdf',
    'https://sharebility.net/download/notes/?wpdmdl=123',
    'https://docs.google.com/document/d/ABC/edit',
    'https://drive.usercontent.google.com/download?id=ABC',
  ])('uses the approved complete provider directly: %s', async source => {
    const fetcher = vi.fn();
    expect(verifiedDocumentUrl(source)).toBe(cloudflareDocumentUrl(source));
    await expect(resolveDocumentUrl(source, fetcher)).resolves.toBe(cloudflareDocumentUrl(source));
    expect(fetcher).not.toHaveBeenCalled();
  });
  it('keeps an incomplete provider link on its source until confirmed', () => {
    const source = 'https://exoticnotes.com/incomplete-notes.pdf';
    expect(verifiedDocumentUrl(source)).toBe(source);
  });
});
