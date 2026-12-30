import { describe, expect, it } from 'vitest';
import { compareDocumentRecency, documentOrder } from '@/lib/document-order';
import { mergeDocumentItems } from '@/lib/integrated-documents';
import { librarySort, orderLibraryDocuments } from '@/lib/library-search';
import type { ResourceRecord } from '@/lib/resources';

const original: ResourceRecord = { title: 'Original lesson 2026', description: '', price: '', pdfUrl: 'https://example.org/original.pdf' };
const addition: ResourceRecord = { title: 'Added lesson 2010', description: '', price: '', pdfUrl: 'https://example.org/addition.pdf' };

describe('document addition order', () => {
  it('defaults to Newest, including invalid or missing sort selections', () => {
    expect(documentOrder(undefined)).toBe('newest');
    expect(documentOrder('invalid')).toBe('newest');
    expect(librarySort(undefined)).toBe('newest');
  });
  it('places newly integrated documents ahead of older documents for Newest', () => {
    const items = mergeDocumentItems([original], [addition]);
    expect([...items].sort((a, b) => compareDocumentRecency(a, b, 'newest')).map(item => item.pdfUrl)).toEqual([addition.pdfUrl, original.pdfUrl]);
  });
  it('places older documents ahead of additions for Oldest', () => {
    const items = mergeDocumentItems([original], [addition]);
    expect([...items].sort((a, b) => compareDocumentRecency(a, b, 'oldest')).map(item => item.pdfUrl)).toEqual([original.pdfUrl, addition.pdfUrl]);
  });
  it('preserves catalog ordering when upload dates are unknown within the same batch', () => {
    expect([original, addition].sort((a, b) => compareDocumentRecency(a, b, 'newest'))).toEqual([original, addition]);
  });
  it('uses the same Newest and Oldest rules in search before pagination', () => {
    const items = mergeDocumentItems([original], [addition]);
    expect(orderLibraryDocuments(items, librarySort(undefined)).map(item => item.pdfUrl)).toEqual([addition.pdfUrl, original.pdfUrl]);
    expect(orderLibraryDocuments(items, 'oldest').map(item => item.pdfUrl)).toEqual([original.pdfUrl, addition.pdfUrl]);
  });
  it('does not make an existing document new merely because it was integrated again', () => {
    expect(mergeDocumentItems([original], [original, addition, addition])).toEqual([original, { ...addition, libraryBatch: 1 }]);
  });
});