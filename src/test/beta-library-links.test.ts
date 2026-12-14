import { describe, expect, it, vi } from 'vitest';
import { youtubeLesson } from '@/lib/youtube-links';
import { documentViewer } from '@/lib/document-viewer';
import { loadNewDocuments } from '@/lib/new-documents';
import { mockBetaCatalogFetch } from './beta-catalog-fetch';

vi.mock('@tanstack/react-start/server', () => ({ getRequest: () => new Request('http://localhost:8080/doc/test') }));

mockBetaCatalogFetch();

describe('Beta lessons and redirected files', () => {
  it.each(['https://youtu.be/pjK1641IUro', 'https://www.youtube.com/watch?v=pjK1641IUro', 'https://youtube.com/shorts/pjK1641IUro'])('recognises an individual video lesson: %s', url => {
    expect(youtubeLesson(url)?.embedUrl).toBe('https://www.youtube-nocookie.com/embed/pjK1641IUro');
    expect(documentViewer(url).kind).toBe('video');
  });
  it.each(['https://youtube.com.evil.example/watch?v=pjK1641IUro', 'https://youtu.be/bad', 'https://youtube.com/playlist?list=pjK1641IUro', 'http://youtu.be/pjK1641IUro'])('rejects deceptive or non-lesson URLs: %s', url => {
    expect(youtubeLesson(url)).toBeNull();
  });
  it('includes real top-class video lessons and Sharebility download-manager records', async () => {
    const items = await loadNewDocuments('top');
    expect(items?.some(item => item.pdfUrl === 'https://youtu.be/pjK1641IUro')).toBe(true);
    expect(items?.some(item => item.pdfUrl === 'https://sharebility.net/download/english-scheme-of-work-for-top-class-term-one-2/?wpdmdl=31230')).toBe(true);
  });
});