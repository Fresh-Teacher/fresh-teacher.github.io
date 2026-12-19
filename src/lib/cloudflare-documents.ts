import { sha1 } from '@noble/hashes/legacy.js';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js';
import { isVerifiedCloudflareUrl } from './cloudflare-verified';

const PUBLIC_BASE = 'https://pub-4ab2914c29a241a28534647438d7d180.r2.dev';
const EXTENSIONS = new Set(['.pdf', '.doc', '.docx', '.ppt', '.pptx', '.xls', '.xlsx', '.rtf', '.zip', '.rar']);
const SOURCE_HOSTS = new Set([
  'api.tutorview.net', 'docs.google.com', 'drive.google.com', 'drive.usercontent.google.com',
  'exoticnotes.com', 'raw.githubusercontent.com', 'sharebility.b-cdn.net', 'sharebility.net',
  'teacher.ac', 'www.asbatdigitallibrary.org', 'www.mukalele.net', 'tutorview.net',
]);

function migratedSource(source: string) {
  try {
    const url = new URL(source);
    if (url.protocol !== 'https:' || url.username || url.password || url.port || !SOURCE_HOSTS.has(url.hostname)) return null;
    if (url.hostname === 'raw.githubusercontent.com' && !url.pathname.startsWith('/Fresh-Teacher/')) return null;
    return url;
  } catch { return null; }
}

/** The exact deterministic object key used by scripts/r2-migration/migrate-images.mjs. */
export function cloudflareDocumentUrl(source: string) {
  const url = migratedSource(source);
  if (!url) return null;
  let extension = url.pathname.match(/\.[a-z0-9]+$/i)?.[0].toLowerCase() ?? '';
  if (!EXTENSIONS.has(extension)) {
    extension = [...url.searchParams.values()]
      .map(value => value.match(/\.[a-z0-9]+$/i)?.[0].toLowerCase() ?? '')
      .find(value => EXTENSIONS.has(value)) ?? '';
  }
  const hash = bytesToHex(sha1(utf8ToBytes(source))).slice(0, 20);
  return `${PUBLIC_BASE}/docs/${hash}${extension}`;
}

/** True only for an exact file address in our own document storage (no query, fragment or other path). */
export function isStoredDocumentUrl(value: string) {
  if (typeof value !== 'string' || !value.startsWith(`${PUBLIC_BASE}/docs/`)) return false;
  try {
    const url = new URL(value);
    if (url.origin !== PUBLIC_BASE || url.search || url.hash || value.includes('?') || value.includes('#')) return false;
    const match = url.pathname.match(/^\/docs\/[0-9a-f]{20}(\.[a-z0-9]+)?$/);
    return !!match && (!match[1] || EXTENSIONS.has(match[1]));
  } catch { return false; }
}

/** Owner-reported complete providers; ExoticNotes still requires per-file confirmation. */
export function isCloudflareOnlyDocument(source: string) {
  const url = migratedSource(source);
  const stored = cloudflareDocumentUrl(source);
  return !!url && !!stored && (url.hostname !== 'exoticnotes.com' || isVerifiedCloudflareUrl(stored));
}

/** Direct link for complete providers and individually verified files. */
export function verifiedDocumentUrl(source: string) {
  const stored = cloudflareDocumentUrl(source);
  return stored && isCloudflareOnlyDocument(source) ? stored : source;
}

/** Complete providers resolve directly; incomplete batches check storage before retaining their source. */
export async function resolveDocumentUrl(source: string, fetcher?: typeof fetch, timeoutMs = 8000) {
  const stored = cloudflareDocumentUrl(source);
  if (!stored) return source;
  if (isCloudflareOnlyDocument(source)) return stored;
  // One check per document serves its cover, size, reader and download, which keeps storage requests low.
  const remembered = fetcher ? undefined : checked.get(source);
  if (remembered) return remembered;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  const result = (async () => {
    try {
      const response = await (fetcher ?? fetch)(stored, { method: 'HEAD', redirect: 'follow', signal: controller.signal });
      return response.ok ? stored : source;
    } catch { return source; }
    finally { clearTimeout(timeout); }
  })();
  if (!fetcher && typeof window !== 'undefined') {
    if (checked.size >= 500) checked.clear();
    checked.set(source, result);
  }
  return result;
}

const checked = new Map<string, Promise<string>>();
/** Forget earlier storage checks (tests, or after connectivity returns). */
export function forgetDocumentChecks() { checked.clear(); }
```

Replace the whole file with this, commit it, and run the workflow again.
