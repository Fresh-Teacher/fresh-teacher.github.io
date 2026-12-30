import { isAdPage, shouldLoadAdsense } from './adsense';

export function shouldRequestManualAd(enabled: boolean, hostname: string, slot: unknown, pathname = '/doc/x') {
  return shouldLoadAdsense(enabled, hostname) && isAdPage(pathname) && typeof slot === 'string' && /^\d+$/.test(slot);
}

export function showCatalogAd(index: number, count: number) {
  if (!Number.isInteger(index) || !Number.isInteger(count) || count <= 0 || index < 0 || index >= count) return false;
  // Short lists get one trailing ad; longer lists keep ads between groups.
  return count <= 6 ? index === count - 1 : (index + 1) % 6 === 0 && index < count - 1;
}

// React can replay effects; each physical ad element must be queued only once.
const requested = new WeakSet<HTMLElement>();
export function requestAdOnce(element: HTMLElement, push: () => void) {
  if (requested.has(element)) return false;
  requested.add(element);
  try { push(); } catch { return false; }
  return true;
}