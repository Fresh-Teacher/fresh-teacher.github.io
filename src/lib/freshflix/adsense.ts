import { adsenseEnabled } from '@/lib/adsense';

export const ADSENSE_CLIENT = "ca-pub-8782637659456848";
export const ADSENSE_SLOTS = { catalog: "6708057658", content: "7993219163" } as const;
export const ADSENSE_SCRIPT = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`;
// The live site (fresh-teacher.github.io) plus the standalone Freshflix domain; previews never request ads.
export const ADSENSE_HOSTS = ["fresh-teacher.github.io", "freshflix.live", "www.freshflix.live"];
// The Library may already have loaded the same publisher script (id "ft-adsense"); never load it twice.
export const ADSENSE_BOOTSTRAP = `if (${JSON.stringify(adsenseEnabled(import.meta.env['VITE_ENABLE_ADSENSE']))} && ${JSON.stringify(ADSENSE_HOSTS)}.includes(window.location.hostname) && !document.getElementById("freshflix-adsense") && !document.getElementById("ft-adsense")) {
  var adScript = document.createElement("script");
  adScript.id = "freshflix-adsense";
  adScript.async = true;
  adScript.crossOrigin = "anonymous";
  adScript.src = ${JSON.stringify(ADSENSE_SCRIPT)};
  adScript.onerror = function(){adScript.remove();};
  document.head.appendChild(adScript);
}`;

export function queueAd(element: HTMLElement, enqueue: () => void) {
  if (element.dataset["adQueued"] || element.dataset["adsbygoogleStatus"]) return;
  if (element.getBoundingClientRect().width <= 0) return;
  element.dataset["adQueued"] = "true";
  try { enqueue(); } catch { delete element.dataset["adQueued"]; }
}