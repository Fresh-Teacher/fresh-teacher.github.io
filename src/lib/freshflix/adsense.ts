export const ADSENSE_CLIENT = "ca-pub-8782637659456848";
export const ADSENSE_SLOTS = { catalog: "6708057658", content: "7993219163" } as const;
export const ADSENSE_SCRIPT = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`;
// Both section bootstrap paths use the same eligibility and script identity.
export { adsenseBootstrap as ADSENSE_BOOTSTRAP } from '@/lib/adsense';
export const ADSENSE_HOSTS = ["fresh-teacher.github.io", "freshflix.live", "www.freshflix.live"];

export function queueAd(element: HTMLElement, enqueue: () => void) {
  if (element.dataset["adQueued"] || element.dataset["adsbygoogleStatus"]) return;
  if (element.getBoundingClientRect().width <= 0) return;
  element.dataset["adQueued"] = "true";
  try { enqueue(); } catch { delete element.dataset["adQueued"]; }
}