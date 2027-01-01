import { Link, useRouterState } from '@tanstack/react-router';
import { LibraryBig, Clapperboard, ShoppingBag, BriefcaseBusiness } from 'lucide-react';
import { themeSectionForPath, type ThemeSection } from '@/lib/theme';

export type AppSection = ThemeSection;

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
  return themeSectionForPath(pathname);
}

const tabs = [
  { section: 'library', to: '/library', label: 'Library', Icon: LibraryBig },
  { section: 'bookshop', to: '/bookshop', label: 'Shop', Icon: ShoppingBag },
  { section: 'jobs', to: '/jobs', label: 'Jobs', Icon: BriefcaseBusiness },
  { section: 'entertainment', to: '/entertainment', label: 'Entertainment', Icon: Clapperboard },
] as const;

/** Group all media sections under the Entertainment hub without changing their themes. */
export function AppBottomNav() {
  // state.location is the destination as soon as a navigation starts, so the tab flips on tap.
  const pathname = useRouterState({ select: s => s.location.pathname });
  const pending = useRouterState({ select: s => s.status === 'pending' });
  const current = appSection(pathname) === 'jobs' ? 'jobs' : appSection(pathname) === 'bookshop' ? 'bookshop' : pathname === '/entertainment' || appSection(pathname) !== 'library' ? 'entertainment' : 'library';
  return (
    <nav className="app-bottom-nav" aria-label="App sections">
      {tabs.map(({ section, to, label, Icon }) => {
        const active = current === section;
        return (
          <Link key={section} to={to} data-active={active} data-pending={pending && active} aria-current={active ? 'page' : undefined}>
            <span className="app-bottom-nav-icon"><Icon strokeWidth={2.25} aria-hidden="true" /></span>
            <span className="app-bottom-nav-label">
              {label}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
