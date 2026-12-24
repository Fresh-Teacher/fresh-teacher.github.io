import { useLocation } from '@tanstack/react-router';
import { AdBanner } from '@/components/ad-banner';
import type { ADSENSE_SLOTS } from '@/lib/freshflix/adsense';

declare global {
  interface Window { adsbygoogle?: { push: (ad: Record<string, never>) => unknown }; }
}

export function AdSenseBanner({ unit }: { unit: keyof typeof ADSENSE_SLOTS }) {
  const identity = useLocation({ select: location => `${location.pathname}:${new URLSearchParams(location.searchStr).get('page') ?? '1'}` });
  return <AdBanner placement={unit === 'content' ? 'document' : 'catalog'} identity={`${identity}:${unit}`} />;
}
