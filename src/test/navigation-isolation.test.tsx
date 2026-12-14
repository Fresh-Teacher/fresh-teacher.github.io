import { memo } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { LibraryShell } from '@/components/library-shell';
const routerMock = vi.hoisted(() => ({ navigate: vi.fn(), history: { back: vi.fn() } }));

const treeRender = vi.hoisted(() => vi.fn());
vi.mock('@tanstack/react-router', () => ({
  useRouter: () => routerMock,
  useRouterState: ({ select }: { select: (state: { status: string }) => unknown }) => select({ status: 'idle' }),
  Link: ({ to, children, ...props }: { to: string; children?: unknown } & Record<string, unknown>) => <a href={to} {...props}>{children as never}</a>,
  useLocation: ({ select }: { select: (location: { pathname: string }) => string }) => select({ pathname: '/' }),
}));
vi.mock('@/components/navigation/nav-tree', async importOriginal => {
  const actual = await importOriginal<typeof import('@/components/navigation/nav-tree')>();
  return {
    ...actual,
    NavTree: memo(function TrackedTree(props: React.ComponentProps<typeof actual.NavTree>) {
      treeRender();
      return <actual.NavTree {...props} />;
    }),
  };
});

afterEach(() => { cleanup(); treeRender.mockClear(); vi.restoreAllMocks(); });

it.each([false, true])('keeps the menu closed until requested (mobile: %s)', (mobile) => {
  vi.spyOn(window, 'matchMedia').mockImplementation(query => ({
    matches: mobile, media: query, onchange: null,
    addListener: vi.fn(), removeListener: vi.fn(), addEventListener: vi.fn(), removeEventListener: vi.fn(), dispatchEvent: vi.fn(),
  }));
  const view = render(<LibraryShell>Library page</LibraryShell>);
  const trigger = screen.getByRole('button', { name: 'Toggle class menu' });
  expect(trigger).toHaveAttribute('aria-expanded', 'false');
  expect(view.container.querySelector('.library-shell')).toHaveClass('library-desktop-closed');
  fireEvent.click(trigger);
  expect(trigger).toHaveAttribute('aria-expanded', 'true');
  fireEvent.click(trigger);
  expect(trigger).toHaveAttribute('aria-expanded', 'false');
});

it('does not redraw the navigation tree for theme changes, drawer visibility, or page-content updates', () => {
  const view = render(<LibraryShell>Page one</LibraryShell>);
  const initialRenders = treeRender.mock.calls.length;
  expect(initialRenders).toBeGreaterThan(0);
  fireEvent.click(screen.getByRole('button', { name: 'Switch to dark theme' }));
  fireEvent.click(screen.getByRole('button', { name: 'Switch to light theme' }));
  fireEvent.click(screen.getByRole('button', { name: 'Toggle class menu' }));
  view.rerender(<LibraryShell>Page two</LibraryShell>);
  expect(treeRender).toHaveBeenCalledTimes(initialRenders);
  fireEvent.click(screen.getByRole('button', { name: 'Nursery Section' }));
  expect(treeRender.mock.calls.length).toBeGreaterThan(initialRenders);
});