import { adsenseBootstrap, adsenseEnabled, isAdPage } from '@/lib/adsense';
import tracking from '@/data/site-tracking.json';

/** Pages exports expose Google's real tag in HTML; editor builds keep the host guard. */
export function AdSenseHead({ pathname }: { pathname: string }) {
  // Pages already sets its public origin. Do not require an extra workflow flag:
  // production-owned publishing files are intentionally preserved during sync.
  const pagesBuild = import.meta.env.PROD
    && (import.meta.env['VITE_GITHUB_PAGES'] === 'true'
      || import.meta.env['VITE_PUBLIC_SITE_URL']?.replace(/\/$/, '') === 'https://fresh-teacher.github.io');
  if (import.meta.env['VITE_ADSENSE_STATIC_HEAD'] === 'true' || pagesBuild) {
    return adsenseEnabled && isAdPage(pathname)
      ? <script id="ft-adsense" async src={tracking.adsenseScript} crossOrigin="anonymous" />
      : null;
  }
  return <script dangerouslySetInnerHTML={{ __html: adsenseBootstrap }} />;
}