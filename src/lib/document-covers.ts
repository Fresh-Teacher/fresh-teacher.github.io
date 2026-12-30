import { cloudflareDocumentUrl } from './cloudflare-documents';
import { CLOUDFLARE_IMAGE_BASE } from './cloudflare-media';

/** Thumbnail hashes use the original catalog address, not the stored document address. */
export function cloudflarePdfThumbnailUrl(source: string) {
  const stored = cloudflareDocumentUrl(source);
  const hash = stored?.match(/\/docs\/([a-f0-9]{20})(?:\.[a-z0-9]+)?$/)?.[1];
  return hash ? `${CLOUDFLARE_IMAGE_BASE}/thumbs/${hash}.webp` : null;
}
