import { describe, expect, it } from 'vitest';
import { countClassResources } from '@/lib/class-hubs';
import snapshot from '@/data/class-resource-counts.json';
import { CATALOG_REPO_RAW } from '@/lib/remote-catalog';

describe('Class card resource totals', () => {
  it('uses the same pinned source as the document pages', () => {
    expect(snapshot.source).toBe(CATALOG_REPO_RAW);
    expect(snapshot.counts['PrimarySixICTLessonNotes.html']).toBe(5);
  });
  it('counts only the original resources the document page can show', () => {
    expect(countClassResources([
      { pdfUrl: 'https://example.org/English.pdf' },
      { pdfUrl: 'https://example.org/English.docx' },
      { pdfUrl: 'https://example.org/English.zip' },
      { pdfUrl: 'https://example.org/README.md' },
    ], [])).toBe(3);
  });

  it('includes merged additions without counting the same added resource twice', () => {
    expect(countClassResources([{ pdfUrl: 'https://example.org/English.pdf' }], [
      { pdfUrl: 'https://example.org/English.pdf' },
      { pdfUrl: 'https://example.org/Science.pdf' },
      { pdfUrl: 'https://example.org/Science.pdf' },
    ])).toBe(2);
  });

  it('shows a genuine empty collection as zero resources', () => {
    expect(countClassResources([], [])).toBe(0);
  });
});