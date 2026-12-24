import { cleanup, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, expect, it, vi } from 'vitest';

const routerMock = vi.hoisted(() => ({ pathname: '/', status: 'idle' }));

vi.mock('@tanstack/react-router', () => ({
  Link: ({ to, children, ...props }: { to: string; children?: unknown } & Record<string, unknown>) => <a href={to} {...props}>{children as never}</a>,
  useRouterState: ({ select }: { select: (s: { location: { pathname: string }; status: string }) => unknown }) =>
    select({ location: { pathname: routerMock.pathname }, status: routerMock.status }),
}));
vi.mock('@/lib/library-search', () => ({ preloadLibrarySearch: vi.fn(() => Promise.resolve([])) }));
vi.mock('@/components/navigation/quick-search', () => ({ QuickSearch: () => null }));

const { AppBar } = await import('@/components/navigation/app-bar');
const { AppBottomNav } = await import('@/components/app-bottom-nav');
const { BRAND_SLOGAN } = await import('@/components/shared/brand-slogan');

afterEach(() => { cleanup(); routerMock.status = 'idle'; });

function renderAppBar() {
  return render(
    <AppBar
      triggerRef={createRef<HTMLButtonElement>()}
      menuExpanded={false}
      installOpen={false}
      onToggleMenu={vi.fn()}
      onToggleInstall={vi.fn()}
      onCloseInstall={vi.fn()}
    />,
  );
}

it('carries the slogan in the top bar', () => {
  renderAppBar();
  const slogan = screen.getByText(BRAND_SLOGAN);
  expect(slogan.closest('a')).toHaveAttribute('href', '/');
});

it('keeps the Library tab active on library pages', () => {
  routerMock.pathname = '/';
  render(<AppBottomNav />);
  expect(screen.getByRole('link', { name: 'Library' })).toHaveAttribute('data-active', 'true');
  expect(screen.getByRole('link', { name: 'Fresh TV — Live' })).toHaveAttribute('data-active', 'false');
});

it('switches the active tab to Fresh TV inside Fresh TV', () => {
  routerMock.pathname = '/freshflix/movie/42';
  render(<AppBottomNav />);
  expect(screen.getByRole('link', { name: 'Fresh TV — Live' })).toHaveAttribute('data-active', 'true');
  expect(screen.getByRole('link', { name: 'Library' })).toHaveAttribute('data-active', 'false');
});

it('gives all four bottom tabs an icon and a readable label', () => {
  routerMock.pathname = '/';
  render(<AppBottomNav />);
  for (const name of ['Library', 'Fresh Radio — Live', 'Fresh TV — Live', 'Fresh Games']) {
    const tab = screen.getByRole('link', { name });
    expect(tab.querySelector('.app-bottom-nav-icon svg')).toBeTruthy();
    expect(tab.querySelector('.app-bottom-nav-label')?.textContent).toBe(name);
  }
});

it('marks Fresh TV active and loading as soon as navigation to Fresh TV starts', () => {
  routerMock.pathname = '/freshflix';
  routerMock.status = 'pending';
  render(<AppBottomNav />);
  const tab = screen.getByRole('link', { name: 'Fresh TV — Live' });
  expect(tab.getAttribute('data-active')).toBe('true');
  expect(tab.getAttribute('data-pending')).toBe('true');
  expect(screen.getByRole('link', { name: 'Library' }).getAttribute('data-pending')).toBe('false');
});

it('switches the active tab to Fresh Games inside Fresh Games', () => {
  routerMock.pathname = '/games/game/tetris';
  render(<AppBottomNav />);
  expect(screen.getByRole('link', { name: 'Fresh Games' })).toHaveAttribute('data-active', 'true');
  expect(screen.getByRole('link', { name: 'Fresh Games' })).toHaveAttribute('href', '/games');
  expect(screen.getByRole('link', { name: 'Library' })).toHaveAttribute('data-active', 'false');
});
