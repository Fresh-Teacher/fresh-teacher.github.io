import { describe, expect, it } from 'vitest';
import { legacyRecoveryPaths, legacyRecoveryTarget } from '@/lib/legacy-recovery';
import { libraryDocumentPaths, MAX_DOCUMENT_PAGES } from '@/lib/library-seo-policy';
import { libraryPagesPaths, MAX_RECOVERY_STATIC_PAGES } from '../../scripts/library-pages-config';
import { documentSlug } from '@/lib/document-metadata';
import { resourceTitle } from '@/lib/resources';
import { resourceTitle as offlineTitle } from '@/lib/resource-title';

describe('Library migration recovery', () => {
  it('recovers the reported old Biology flipbook page to its exact original catalog', () => {
    expect(legacyRecoveryTarget('/Pdflip/SeniorFiveBiologyPastPapers.html')).toBe('/SeniorFiveBiologyPastPapers.html');
  });
  it('does not invent destinations for missing pages or redirect raw PDFs', () => {
    expect(legacyRecoveryTarget('/Pdflip/no-such-page.html')).toBeUndefined();
    expect(legacyRecoveryTarget('/p2/P.%202%20MTC%20SET%20I.pdf')).toBeUndefined();
    expect(legacyRecoveryTarget('/Pdflip/../../index.html')).toBeUndefined();
    expect(legacyRecoveryTarget('/Pdflip/%ZZ.html')).toBeUndefined();
  });
  it('only exports aliases that resolve to a registered destination', () => {
    const paths = legacyRecoveryPaths();
    expect(paths).toContain('/Pdflip/SeniorFiveBiologyPastPapers.html');
    expect(paths.length).toBeGreaterThan(0);
    for (const path of paths) expect(legacyRecoveryTarget(path)).toBeDefined();
  });
  it('advertises documents only when the matching static export is enabled', () => {
    expect(libraryDocumentPaths(false)).toEqual([]);
    expect(libraryDocumentPaths(true)).toHaveLength(12000);
    expect(libraryDocumentPaths(true).length).toBeLessThanOrEqual(MAX_DOCUMENT_PAGES);
    const exported = new Set(libraryPagesPaths());
    const missing = libraryDocumentPaths(true).filter(path => !exported.has(path));
    expect(missing).toEqual([]);
    expect(libraryPagesPaths().length).toBeLessThanOrEqual(MAX_RECOVERY_STATIC_PAGES);
  });
  it('refuses unbounded or unsafe document export paths', () => {
    expect(() => libraryPagesPaths(Array.from({ length: 12001 }, () => '/doc/0123456789abcdef-document'))).toThrow();
    expect(() => libraryPagesPaths(['/doc/../../private'])).toThrow();
  });
  it('uses identical document identity in offline selection and the reader without altering PDF URLs', () => {
    const item = { pdfUrl: 'https://fresh-teacher.github.io/p2/P.%202%20MTC%20SET%20I.pdf', description: '', price: 0 };
    expect(offlineTitle(item)).toBe(resourceTitle(item));
    expect(documentSlug(item)).toMatch(/^[a-f0-9]{16}-p-2-mtc-set-i$/);
    expect(item.pdfUrl).toBe('https://fresh-teacher.github.io/p2/P.%202%20MTC%20SET%20I.pdf');
  });
});