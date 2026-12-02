import { Link, useRouterState } from '@tanstack/react-router';
import { Clapperboard, LibraryBig } from 'lucide-react';

export function isEntertainmentPath(pathname: string) {
  return pathname === '/freshflix' || pathname.startsWith('/freshflix/');
}

/** Sticky WhatsApp-style tab bar switching between the Library and Freshflix. */
export function AppBottomNav() {
  // state.location is the destination as soon as a navigation starts, so the tab flips on tap.
  const pathname = useRouterState({ select: s => s.location.pathname });
  const pending = useRouterState({ select: s => s.status === 'pending' });
  const entertainment = isEntertainmentPath(pathname);
  return (
    <nav className="app-bottom-nav" aria-label="App sections">
      <Link to="/" data-active={!entertainment} data-pending={pending && !entertainment} aria-current={!entertainment ? 'page' : undefined}>
        <span className="app-bottom-nav-icon"><LibraryBig strokeWidth={2.25} aria-hidden="true" /></span>
        <span className="app-bottom-nav-label">Library</span>
      </Link>
      <Link to="/freshflix" data-active={entertainment} data-pending={pending && entertainment} aria-current={entertainment ? 'page' : undefined}>
        <span className="app-bottom-nav-icon"><Clapperboard strokeWidth={2.25} aria-hidden="true" /></span>
        <span className="app-bottom-nav-label">Entertainment</span>
      </Link>
    </nav>
  );
}
