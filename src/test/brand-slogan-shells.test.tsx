import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const routerMock = vi.hoisted(() => ({ pathname: '/radio' }));

vi.mock('@tanstack/react-router', () => ({
  Link: ({ to, children, asChild: _asChild, preload: _preload, activeProps: _activeProps, ...props }: { to: string; children?: unknown; asChild?: unknown; preload?: unknown; activeProps?: unknown } & Record<string, unknown>) => <a href={to} {...props}>{children as never}</a>,
  useNavigate: () => vi.fn(),
  useLocation: (options?: { select: (s: { pathname: string }) => unknown }) => options ? options.select({ pathname: routerMock.pathname }) : { pathname: routerMock.pathname },
  useHydrated: () => true,
  useSearch: () => ({}),
}));

vi.mock('@/lib/music/catalog', () => ({ searchOptions: () => ({}) }));
vi.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({}),
  useSuspenseQuery: () => ({ data: { categories: [], items: [] } }),
}));
vi.mock('@/lib/games/catalog', () => ({
  catalogManifestQueryOptions: () => ({}),
  catalogPageQueryOptions: () => ({}),
}));

vi.mock('@/components/ui/button', () => ({
  Button: ({ children, asChild: _asChild, variant: _variant, size: _size, ...props }: { children?: unknown; asChild?: unknown; variant?: unknown; size?: unknown } & Record<string, unknown>) => <button {...props}>{children as never}</button>,
}));

vi.mock('@/components/ui/sheet', () => ({
  Sheet: ({ children }: { children?: unknown }) => <>{children as never}</>,
  SheetTrigger: ({ children }: { children?: unknown }) => <>{children as never}</>,
  SheetContent: ({ children }: { children?: unknown }) => <div>{children as never}</div>,
  SheetTitle: ({ children }: { children?: unknown }) => <h2>{children as never}</h2>,
  SheetClose: ({ children }: { children?: unknown }) => <>{children as never}</>,
  SheetDescription: ({ children }: { children?: unknown }) => <p>{children as never}</p>,
}));

vi.mock('@/components/music/ShellControls', () => ({ ThemeToggle: () => null, BackToTop: () => null }));
vi.mock('@/components/music/CatalogUI', () => ({ SearchForm: () => null }));
vi.mock('@/components/site-footer', () => ({ SiteFooter: () => null }));

vi.mock('@/components/freshflix/ThemeToggle', () => ({ ThemeToggle: () => null }));
vi.mock('@/components/freshflix/NavigationDrawer', () => ({ NavigationDrawer: () => null }));
vi.mock('@/components/freshflix/QuickSearch', () => ({ QuickSearch: () => null }));

const { AppShell } = await import('@/components/music/AppShell');
const { Navbar } = await import('@/components/freshflix/Navbar');
const { PortalChrome } = await import('@/components/games/portal-chrome');
const { BRAND_SLOGAN } = await import('@/components/shared/brand-slogan');

afterEach(cleanup);

function sloganLinks() {
  return screen.getAllByText(BRAND_SLOGAN).map(slogan => slogan.closest('a'));
}

describe('the app slogan in every section top bar', () => {
  it('sits under the name in the Fresh Radio bar', () => {
    routerMock.pathname = '/radio';
    render(<AppShell><p>radio page</p></AppShell>);
    const links = sloganLinks();
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) expect(link).toHaveAttribute('href', '/radio');
  });

  it('sits under the name in the Fresh TV bar', () => {
    render(<Navbar />);
    const links = sloganLinks();
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) expect(link).toHaveAttribute('href', '/freshflix');
  });

  it('sits under the name in the Fresh Games wooden bar', () => {
    routerMock.pathname = '/games';
    render(<PortalChrome><p>games page</p></PortalChrome>);
    const links = sloganLinks();
    expect(links).toHaveLength(1);
    for (const link of links) expect(link).toHaveAttribute('href', '/games');
    expect(screen.getByRole('banner')).toHaveClass('wooden-top-bar');
  });

  it('opens Games search from its shared search icon and closes it', () => {
    routerMock.pathname = '/games';
    render(<PortalChrome><p>games page</p></PortalChrome>);
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Search games' }));
    expect(screen.getByRole('combobox', { name: 'Quick search Fresh Games' })).toHaveFocus();
    fireEvent.click(screen.getByRole('button', { name: 'Close search' }));
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
  });

  it.each([{ key: 'k', ctrlKey: true }, { key: 'k', metaKey: true }, { key: '/' }])('opens Games search with %j', shortcut => {
    routerMock.pathname = '/games';
    render(<PortalChrome><p>games page</p></PortalChrome>);
    fireEvent.keyDown(window, shortcut);
    expect(screen.getByRole('combobox', { name: 'Quick search Fresh Games' })).toHaveFocus();
  });
});
