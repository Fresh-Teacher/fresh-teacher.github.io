import type { ResourceRecord } from './resources';

export type DocumentOrder = 'newest' | 'oldest' | 'source' | 'title-asc' | 'title-desc' | 'size-asc' | 'size-desc';

export function documentOrder(value: unknown): DocumentOrder {
  return value === 'oldest' || value === 'source' || value === 'title-asc' || value === 'title-desc' || value === 'size-asc' || value === 'size-desc' ? value : 'newest';
}

// Existing catalogs have no individual upload timestamps. Compare known addition
// batches and keep the original stable ordering within each batch.
export function compareDocumentRecency(a: ResourceRecord, b: ResourceRecord, order: 'newest' | 'oldest') {
  const difference = (a.libraryBatch ?? 0) - (b.libraryBatch ?? 0);
  return order === 'oldest' ? difference : -difference;
}