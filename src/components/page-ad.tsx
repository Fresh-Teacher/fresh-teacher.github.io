import { useLocation } from '@tanstack/react-router';
import { isAdPage } from '@/lib/adsense';
import { AdBanner } from './ad-banner';

/** A fresh slot on navigation, never a timer-based ad refresh. */
export function PageAd({ placement = 'catalog' }: { placement?: 'catalog' | 'document' }) {
  const identity = useLocation({ select: location => `${location.pathname}:${new URLSearchParams(location.searchStr).get('page') ?? '1'}` });
  const path = identity.split(':')[0] ?? '/';
  if (!isAdPage(path)) return null;
  return <AdBanner placement={placement} identity={`${identity}:${placement}`} />;
}
