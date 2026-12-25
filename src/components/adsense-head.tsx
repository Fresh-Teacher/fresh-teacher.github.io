import { adsenseBootstrap, adsenseEnabled, isAdPage } from '@/lib/adsense';
import tracking from '@/data/site-tracking.json';

/** Pages exports expose Google's real tag in HTML; editor builds keep the host guard. */
export function AdSenseHead({ pathname }: { pathname: string }) {
  if (import.meta.env['VITE_ADSENSE_STATIC_HEAD'] === 'true') {
    return adsenseEnabled && isAdPage(pathname)
      ? <script id="ft-adsense" async src={tracking.adsenseScript} crossOrigin="anonymous" />
      : null;
  }
  return <script dangerouslySetInnerHTML={{ __html: adsenseBootstrap }} />;
}