import { Link, useRouterState } from '@tanstack/react-router';
import { Gamepad2, LibraryBig, Radio, Tv } from 'lucide-react';

export type AppSection = 'library' | 'radio' | 'television' | 'games';

/** Television is Fresh TV; the name is kept for existing callers. */
export function isEntertainmentPath(pathname: string) {
  return pathname === '/freshflix' || pathname.startsWith('/freshflix/');
}

export function isRadioPath(pathname: string) {
  return pathname === '/radio' || pathname.startsWith('/radio/');
}

export function isGamesPath(pathname: string) {
  return pathname === '/games' || pathname.startsWith('/games/');
}

export function appSection(pathname: string): AppSection {
  if (isGamesPath(pathname)) return 'games';
  if (isEntertainmentPath(pathname)) return 'television';
  if (isRadioPath(pathname)) return 'radio';
  return 'library';
}

const tabs = [
  { section: 'library', to: '/', label: 'Library', Icon: LibraryBig },
  { section: 'radio', to: '/radio', label: 'Fresh Radio', Icon: Radio },
  { section: 'television', to: '/freshflix', label: 'Fresh TV', Icon: Tv },
  { section: 'games', to: '/games', label: 'Fresh Games', Icon: Gamepad2 },
] as const;

/** Sticky WhatsApp-style tab bar switching between the Library, Radio, Television and Games. */
export function AppBottomNav() {
  // state.location is the destination as soon as a navigation starts, so the tab flips on tap.
  const pathname = useRouterState({ select: s => s.location.pathname });
  const pending = useRouterState({ select: s => s.status === 'pending' });
  const current = appSection(pathname);
  return (
    <nav className="app-bottom-nav" aria-label="App sections">
      {tabs.map(({ section, to, label, Icon }) => {
        const active = current === section;
        return (
          <Link key={section} to={to} data-active={active} data-pending={pending && active} aria-current={active ? 'page' : undefined}>
            <span className="app-bottom-nav-icon"><Icon strokeWidth={2.25} aria-hidden="true" /></span>
            <span className="app-bottom-nav-label">
              {label}
              {(section === 'radio' || section === 'television') && <><span className="app-bottom-nav-live" aria-hidden="true" /><span className="sr-only"> — Live</span></>}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
