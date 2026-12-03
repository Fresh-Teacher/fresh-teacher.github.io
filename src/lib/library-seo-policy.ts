import documentPaths from '@/data/seo/document-paths.json';

export const MAX_DOCUMENT_PAGES = 12000;
export const SEARCH_ROBOTS = 'noindex, follow';
export function libraryDocumentPaths(enabled = import.meta.env['VITE_LIBRARY_DOCUMENT_PAGES'] === 'true'): string[] {
  if (!enabled) return [];
  if (documentPaths.length > MAX_DOCUMENT_PAGES) throw new Error('Document page limit exceeded');
  return documentPaths;
}