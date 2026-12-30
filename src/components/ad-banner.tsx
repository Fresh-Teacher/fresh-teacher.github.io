import { useEffect, useRef } from 'react';
import units from '@/data/ad-units.json';
import tracking from '@/data/site-tracking.json';
import { adsenseEnabled, ensureAdsenseScript } from '@/lib/adsense';
import { requestAdOnce, shouldRequestManualAd } from '@/lib/manual-ads';

export function AdBanner({ placement, identity, eager = false }: { placement: keyof typeof units; identity: string; eager?: boolean }) {
  const element = useRef<HTMLModElement>(null);
  const slot = units[placement];
  useEffect(() => {
    const node = element.current;
    if (!node || !shouldRequestManualAd(adsenseEnabled, location.hostname, slot, location.pathname)) return;
    const script = ensureAdsenseScript();
    if (!script) return;
    let visible = eager;
    const request = () => {
      if (!shouldRequestManualAd(adsenseEnabled, location.hostname, slot, location.pathname) || !visible || !node.isConnected || node.getBoundingClientRect().width <= 0
        || node.dataset['adsbygoogleStatus'] || node.dataset['adQueued']) return;
      requestAdOnce(node, () => {
        const queue: Record<string, never>[] = [];
        (window.adsbygoogle ??= queue).push({});
        node.dataset['adQueued'] = 'true';
      });
    };
    const observer = eager || typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(entries => {
      visible = entries.some(entry => entry.isIntersecting);
      request();
    }, { rootMargin: '200px' });
    if (observer) observer.observe(node);
    else { visible = true; request(); }
    // Script load and width changes can recover an initially zero-width container.
    const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(request);
    resize?.observe(node);
    script.addEventListener('load', request);
    return () => { observer?.disconnect(); resize?.disconnect(); script.removeEventListener('load', request); };
  }, [slot, identity, eager]);

  return <aside className="library-ad" aria-label="Advertisement">
    <p className="library-ad-label">Advertisement</p>
    <div className="library-ad-space">
      <ins key={identity} ref={element} className="adsbygoogle library-ad-unit" data-ad-client={tracking.adsensePublisher} data-ad-slot={slot} data-ad-format="auto" data-full-width-responsive="true" />
    </div>
  </aside>;
}
