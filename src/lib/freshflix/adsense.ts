import { ADSENSE_HOSTS, isAdsenseHost } from '@/lib/adsense';

export const ADSENSE_CLIENT = "ca-pub-8782637659456848";
export const ADSENSE_SLOTS = { catalog: "6708057658", content: "7993219163" } as const;
export const ADSENSE_SCRIPT = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`;
// One allowlist for the whole app: the shared head bootstrap loads the site tag on these hosts.
export { ADSENSE_HOSTS, isAdsenseHost };

export function queueAd(element: HTMLElement, enqueue: () => void) {
  if (element.dataset["adQueued"] || element.dataset["adsbygoogleStatus"]) return;
  if (element.getBoundingClientRect().width <= 0) return;
  element.dataset["adQueued"] = "true";
  try { enqueue(); } catch { delete element.dataset["adQueued"]; }
}
