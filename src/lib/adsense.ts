import tracking from '@/data/site-tracking.json';

// Static exports do not copy local environment files. An explicit false remains a kill switch.
export function adsenseEnabled(value: string | undefined) {
  return value !== 'false';
}

export function shouldLoadAdsense(enabled: boolean, hostname: string) {
  return enabled && hostname === 'fresh-teacher.github.io';
}

// Ads run on every Library page (home, class hubs, catalogs, documents); FreshFlix loads its own script.
export function isAdPage(pathname: string) {
  return !/^\/freshflix(\/|$)/.test(pathname);
}

// Runs in the document head; preview hosts never request ads.
export const adsenseBootstrap = `(function(){var enabled=${JSON.stringify(adsenseEnabled(import.meta.env['VITE_ENABLE_ADSENSE']))};var allowed=${shouldLoadAdsense.toString()};var page=${isAdPage.toString()};if(!allowed(enabled,location.hostname)||!page(location.pathname)||document.getElementById('ft-adsense')||document.getElementById('freshflix-adsense'))return;var s=document.createElement('script');s.id='ft-adsense';s.async=true;s.crossOrigin='anonymous';s.src=${JSON.stringify(tracking.adsenseScript)};s.onerror=function(){s.remove();};document.head.appendChild(s);})();`;

// Loads the shared publisher script after in-app navigation onto any Library page.
export function ensureAdsenseScript({ hosts = ['fresh-teacher.github.io'], entertainment = false }: { hosts?: readonly string[]; entertainment?: boolean } = {}) {
  if (!adsenseEnabled(import.meta.env['VITE_ENABLE_ADSENSE']) || !hosts.includes(location.hostname) || (!entertainment && !isAdPage(location.pathname))) return null;
  const existing = (document.getElementById('ft-adsense') ?? document.getElementById('freshflix-adsense')) as HTMLScriptElement | null;
  if (existing) return existing;
  const s = document.createElement('script');
  s.id = 'ft-adsense'; s.async = true; s.crossOrigin = 'anonymous'; s.src = tracking.adsenseScript;
  s.addEventListener('error', () => s.remove(), { once: true });
  document.head.appendChild(s);
  return s;
}
