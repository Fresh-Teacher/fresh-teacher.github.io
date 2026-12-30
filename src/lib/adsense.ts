import tracking from '@/data/site-tracking.json';

// Explicit opt-out remains available; production no longer depends on an unset build flag.
export const adsenseEnabled = import.meta.env['VITE_ENABLE_ADSENSE'] !== 'false';
export function shouldLoadAdsense(enabled: boolean, hostname: string) {
  return enabled && ['fresh-teacher.github.io', 'freshflix.live', 'www.freshflix.live'].includes(hostname);
}

// Content pages may carry ads. Utility and legal pages must not become ad-only screens.
export function isAdPage(pathname: string) {
  return !/^\/(?:api|_serverFn|studio)(?:\/|$)/.test(pathname)
    && !/(?:^|\/)(?:about|privacy|privacy-policy|terms|terms-conditions|disclaimer|dmca|copyright|cookies|sitemap\.xml|robots\.txt|ads\.txt)(?:\/|$)/.test(pathname);
}

export const adsenseBootstrap = `(function(){var enabled=${JSON.stringify(adsenseEnabled)};var allowed=${shouldLoadAdsense.toString()};var page=${isAdPage.toString()};if(!allowed(enabled,window.location.hostname)||!page(window.location.pathname||'/')||document.getElementById('ft-adsense')||document.getElementById('freshflix-adsense'))return;var s=document.createElement('script');s.id='ft-adsense';s.async=true;s.crossOrigin='anonymous';s.src=${JSON.stringify(tracking.adsenseScript)};document.head.appendChild(s);})();`;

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
