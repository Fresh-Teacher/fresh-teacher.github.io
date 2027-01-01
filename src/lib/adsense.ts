import tracking from '@/data/site-tracking.json';

// Explicit opt-out remains available; production no longer depends on an unset build flag.
export const adsenseEnabled = import.meta.env['VITE_ENABLE_ADSENSE'] !== 'false';

// One allowlist for every section: ads serve only on these production addresses.
export const ADSENSE_HOSTS: readonly string[] = [
  'fresh-teacher.github.io',
  'freshflix.live',
  'www.freshflix.live',
  'freshteachers.technology',
  'www.freshteachers.technology',
  'freshteachers.tech',
  'www.freshteachers.tech',
];

export function shouldLoadAdsense(enabled: boolean, hostname: string) {
  return enabled && ADSENSE_HOSTS.includes(hostname);
}

// Content pages may carry ads. Utility and legal pages must not become ad-only screens.
export function isAdPage(pathname: string) {
  return !/^\/(?:api|_serverFn|studio)(?:\/|$)/.test(pathname)
    && !/(?:^|\/)(?:about|privacy|privacy-policy|terms|terms-conditions|disclaimer|dmca|copyright|cookies|sitemap\.xml|robots\.txt|ads\.txt)(?:\/|$)/.test(pathname);
}

// The bootstrap runs ahead of the app bundle, so it carries its own copy of the allowlist.
export const adsenseBootstrap = `(function(){var enabled=${JSON.stringify(adsenseEnabled)};var hosts=${JSON.stringify(ADSENSE_HOSTS)};var page=${isAdPage.toString()};if(!enabled||!hosts.includes(window.location.hostname)||!page(window.location.pathname||'/')||document.getElementById('ft-adsense')||document.getElementById('freshflix-adsense'))return;var s=document.createElement('script');s.id='ft-adsense';s.async=true;s.crossOrigin='anonymous';s.src=${JSON.stringify(tracking.adsenseScript)};document.head.appendChild(s);})();`;

// Called after hydration as well as navigation; never loads ads in editor sessions.
export function ensureAdsenseScript() {
  if (!shouldLoadAdsense(adsenseEnabled, window.location.hostname) || !isAdPage(window.location.pathname)) return null;
  const existing = (document.getElementById('ft-adsense') ?? document.getElementById('freshflix-adsense')) as HTMLScriptElement | null;
  if (existing) return existing;
  const script = document.createElement('script');
  script.id = 'ft-adsense'; script.async = true; script.crossOrigin = 'anonymous'; script.src = tracking.adsenseScript;
  document.head.appendChild(script);
  return script;
}
