import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const routerMock = vi.hoisted(() => ({ pathname: '/radio' }));

vi.mock('@tanstack/react-router', () => ({
  Link: ({ to, children, asChild: _asChild, preload: _preload, activeProps: _activeProps, ...props }: { to: string; children?: unknown; asChild?: unknown; preload?: unknown; activeProps?: unknown } & Record<string, unknown>) => <a href={to} {...props}>{children as never}</a>,
  useNavigate: () => vi.fn(),
  useLocation: ({ select }: { select: (s: { pathname: string }) => unknown }) => select({ pathname: routerMock.pathname }),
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
}));

vi.mock('@/components/music/ShellControls', () => ({ ThemeToggle: () => null, BackToTop: () => null }));
vi.mock('@/components/music/CatalogUI', () => ({ SearchForm: () => null }));
vi.mock('@/components/site-footer', () => ({ SiteFooter: () => null }));

vi.mock('@/components/freshflix/ThemeToggle', () => ({ ThemeToggle: () => null }));
vi.mock('@/components/freshflix/NavigationDrawer', () => ({ NavigationDrawer: () => null }));
vi.mock('@/components/freshflix/QuickSearch', () => ({ QuickSearch: () => null }));

const { AppShell } = await import('@/components/music/AppShell');
const { Navbar } = await import('@/components/freshflix/Navbar');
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
});
