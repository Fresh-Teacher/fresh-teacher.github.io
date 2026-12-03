import { useEffect, useRef } from "react";
import { ADSENSE_CLIENT, ADSENSE_HOSTS, ADSENSE_SLOTS, queueAd } from "@/lib/freshflix/adsense";
import { ensureAdsenseScript } from "@/lib/adsense";

declare global {
  interface Window { adsbygoogle?: { push: (ad: Record<string, never>) => unknown }; }
}

export function AdSenseBanner({ unit }: { unit: keyof typeof ADSENSE_SLOTS }) {
  const ref = useRef<HTMLModElement>(null);
  useEffect(() => {
    const element = ref.current;
    // Keep editor/test sessions from generating ad impressions.
    if (!element || !ADSENSE_HOSTS.includes(window.location.hostname)) return;
    // Head scripts don't rerun on in-app navigation from the Library, so load the publisher script here too.
    const script = ensureAdsenseScript({ hosts: ADSENSE_HOSTS, entertainment: true });
    if (!script) return;
    const request = () => {
      if (!element.isConnected || element.closest('[inert]')) return;
      queueAd(element, () => {
        const queue: Record<string, never>[] = [];
        (window.adsbygoogle ??= queue).push({});
      });
    };
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      request();
    }, { rootMargin: "400px" });
    observer.observe(element);
    const onLoad = () => {
      const bounds = element.getBoundingClientRect();
      if (bounds.bottom >= -400 && bounds.top <= window.innerHeight + 400) request();
    };
    script.addEventListener('load', onLoad);
    return () => { observer.disconnect(); script.removeEventListener('load', onLoad); };
  }, [unit]);
  return (
    <aside aria-label="Advertisement" className="ad-placement my-8 w-full min-w-0 overflow-hidden border-y border-border py-3">
      <p className="mb-2 text-center text-[10px] uppercase text-muted-foreground">Advertisement</p>
      <div className="ad-slot-frame w-full overflow-hidden">
        <ins key={unit} ref={ref} className="adsbygoogle block h-full w-full"
          data-ad-client={ADSENSE_CLIENT} data-ad-slot={ADSENSE_SLOTS[unit]}
          data-ad-format="auto" data-full-width-responsive="true" />
      </div>
    </aside>
  );
}
