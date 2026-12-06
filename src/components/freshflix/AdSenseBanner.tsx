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
    ensureAdsenseScript();
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      queueAd(element, () => {
        const queue: Record<string, never>[] = [];
        (window.adsbygoogle ??= queue).push({});
      });
    }, { rootMargin: "400px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return (
    <aside aria-label="Advertisement" className="ad-placement my-8 w-full min-w-0 overflow-hidden border-y border-border py-3">
      <p className="mb-2 text-center text-[10px] uppercase text-muted-foreground">Advertisement</p>
      <div className="ad-slot-frame w-full overflow-hidden">
        <ins ref={ref} className="adsbygoogle block h-full w-full"
          data-ad-client={ADSENSE_CLIENT} data-ad-slot={ADSENSE_SLOTS[unit]}
          data-ad-format="auto" data-full-width-responsive="true" />
      </div>
    </aside>
  );
}
