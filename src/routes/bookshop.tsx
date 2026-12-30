import { useCallback, type MouseEvent } from 'react';
import { createFileRoute, Link, Outlet, useRouter, type ErrorComponentProps } from '@tanstack/react-router';
import { BookshopShell } from '@/components/bookshop/bookshop-shell';
import { useIsolateFromLibraryStyles } from '@/lib/isolate-library-styles';

export const Route = createFileRoute('/bookshop')({
  staticData: { sitemap: false },
  component: BookshopLayout,
  notFoundComponent: () => <main><h1>Page not found</h1><Link to="/bookshop">Bookshop home</Link></main>,
  errorComponent: BookshopError,
});

function BookshopLayout() {
  useIsolateFromLibraryStyles();
  const router = useRouter();
  // The imported pages use plain links: open them in-app so background music keeps playing.
  const openLink = useCallback((event: MouseEvent<HTMLDivElement>) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const anchor = (event.target as Element).closest<HTMLAnchorElement>('a[href]');
    if (!anchor || anchor.target === '_blank' || anchor.hasAttribute('download')) return;
    const url = new URL(anchor.href, window.location.href);
    if (url.origin !== window.location.origin || (url.pathname === window.location.pathname && url.hash)) return;
    event.preventDefault();
    void router.navigate({ href: url.pathname + url.search + url.hash });
  }, [router]);
  return <div onClick={openLink} style={{ display: 'contents' }}><BookshopShell><Outlet /></BookshopShell></div>;
}

function BookshopError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return <main><h1>The Bookshop didn’t load</h1>
    <button type="button" onClick={() => { void router.invalidate(); reset(); }}>Try again</button>
    <Link to="/bookshop">Bookshop home</Link></main>;
}
