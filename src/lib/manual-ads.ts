import { isAdPage, shouldLoadAdsense } from './adsense';

export function shouldRequestManualAd(enabled: boolean, hostname: string, slot: unknown, pathname = '/doc/x') {
  return shouldLoadAdsense(enabled, hostname) && isAdPage(pathname) && typeof slot === 'string' && /^\d+$/.test(slot);
}

export function showCatalogAd(index: number, count: number) {
  return Number.isInteger(index) && index >= 0 && (index + 1) % 8 === 0 && index < count - 1;
}

// React can replay effects; each physical ad element must be queued only once.
const requested = new WeakSet<HTMLElement>();
export function requestAdOnce(element: HTMLElement, push: () => void) {
  if (requested.has(element) || element.dataset['adsbygoogleStatus']) return false;
  try { push(); } catch { return false; }
  requested.add(element);
  return true;
}