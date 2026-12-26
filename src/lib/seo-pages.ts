import documents from '../data/seo-document-pages.json';

/** Fixed class-balanced sample, not a popularity ranking or an unbounded catalog. */
export const MAX_DOCUMENT_SEO_PAGES = 48;
export function documentSeoPaths() {
  if (documents.length > MAX_DOCUMENT_SEO_PAGES) throw new Error('Document SEO page limit exceeded.');
  return documents.map(document => `/doc/${document.slug}`);
}

/** Pages serves extensionless exported pages from directories, with a trailing slash. */
export function exportedPagePath(path: string, staticHosting = import.meta.env['VITE_GITHUB_PAGES'] === 'true') {
  if (!staticHosting || path === '/' || path.endsWith('/') || /[?#]/.test(path) || /\.[^/]+$/.test(path)) return path;
  return `${path}/`;
}
