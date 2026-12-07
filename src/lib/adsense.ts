import tracking from '@/data/site-tracking.json';

// Domains allowed to request ads. Previews, localhost and every other host stay dormant.
export const ADSENSE_HOSTS: readonly string[] = ['fresh-teacher.github.io', 'freshflix.live', 'www.freshflix.live'];

export function isAdsenseHost(hostname: string) {
  return ADSENSE_HOSTS.includes(hostname);
}

// Manual ad units only appear on individual document pages, never on the homepage or class menus.
export function isAdPage(pathname: string) {
  return /^\/doc\/[^/]+/.test(pathname);
}

// The AdSense site tag. It runs in the document head of every page on an allowed host so Google
// finds it wherever it crawls, and it never requests ads from previews or localhost.
export const adsenseBootstrap = `(function(){var hosts=${JSON.stringify(ADSENSE_HOSTS)};if(hosts.indexOf(location.hostname)<0)return;if(document.getElementById('ft-adsense')||document.getElementById('freshflix-adsense'))return;var s=document.createElement('script');s.id='ft-adsense';s.async=true;s.crossOrigin='anonymous';s.src=${JSON.stringify(tracking.adsenseScript)};document.head.appendChild(s);})();`;

// Loads the ad script after in-app navigation onto a page with an ad unit.
export function ensureAdsenseScript() {
  const existing = (document.getElementById('ft-adsense') ?? document.getElementById('freshflix-adsense')) as HTMLScriptElement | null;
  if (existing) return existing;
  const s = document.createElement('script');
  s.id = 'ft-adsense'; s.async = true; s.crossOrigin = 'anonymous'; s.src = tracking.adsenseScript;
  document.head.appendChild(s);
  return s;
}
