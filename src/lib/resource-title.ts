import type { ResourceRecord } from './resources';

const titleCache = new WeakMap<ResourceRecord, string>();
export function resourceTitle(item: ResourceRecord) {
  let title = titleCache.get(item);
  if (title === undefined) { title = readTitle(item); titleCache.set(item, title); }
  return title;
}

function readTitle(item: ResourceRecord) {
  let name = item.title?.trim() || item.pdfUrl.substring(item.pdfUrl.lastIndexOf('/') + 1).split('?')[0] || 'Document';
  try { name = decodeURIComponent(name); } catch { /* Keep malformed source filenames intact. */ }
  return name.replace(/\.(pdf|docx?|pptx?|xlsx?)$/i, '').replace(/[_-]+/g, ' ').replace(/\b([ps])[\s.]*([1-7])\b/gi, '$1.$2').replace(/\s+/g, ' ').trim()
    .split(' ').map(word => /^(p\.?\d|s\.?\d|mtc|sst|ple|uce|uace|cre|ire|ii?|iii|iv|vi?)$/i.test(word) ? word.toUpperCase() : word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()).join(' ');
}