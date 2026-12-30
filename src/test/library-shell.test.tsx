import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LibraryShell } from '@/components/library-shell';
import { offerInstall } from '@/lib/app-installation';
const routerMock = vi.hoisted(() => ({ navigate: vi.fn(), preloadRoute: vi.fn().mockResolvedValue(undefined), history: { back: vi.fn() } }));
const searchWarm = vi.hoisted(() => vi.fn().mockResolvedValue([]));
vi.mock('@/lib/library-search', () => ({ preloadLibrarySearch: searchWarm, searchLibrary: vi.fn().mockResolvedValue({ total: 0, items: [] }) }));

const location = vi.hoisted(() => ({ pathname: '/' }));
vi.mock('@tanstack/react-router', () => ({
  useRouter: () => routerMock,
  useRouterState: ({ select }: { select: (state: { status: string }) => unknown }) => select({ status: 'idle' }),
  Link: ({ to, children, ...props }: { to: string; children?: unknown } & Record<string, unknown>) => <a href={to} {...props}>{children as never}</a>,
  useLocation: ({ select }: { select: (value: typeof location) => string }) => select(location),
}));

afterEach(() => { cleanup(); vi.restoreAllMocks(); location.pathname = '/'; offerInstall(null); localStorage.clear(); });

describe('Shared class navigation', () => {
  it('keeps Entertainment menu unmounted until tapped and does not speculate on destinations', () => {
    render(<LibraryShell lightweight><a href="/p1.html">P1</a></LibraryShell>);
    expect(screen.queryByRole('button', { name: 'Nursery Section' })).not.toBeInTheDocument();
    routerMock.preloadRoute.mockClear();
    fireEvent.pointerOver(screen.getByText('P1'));
    fireEvent.touchStart(screen.getByText('P1'));
    expect(routerMock.preloadRoute).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Toggle class menu' }));
    expect(screen.getByRole('button', { name: 'Nursery Section' })).toBeInTheDocument();
  });
  it('downloads Entertainment Library search only when opened, not at idle or focus', () => {
    vi.useFakeTimers();
    searchWarm.mockClear();
    render(<LibraryShell lightweight>Entertainment</LibraryShell>);
    vi.advanceTimersByTime(5000);
    const search = screen.getByRole('button', { name: 'Search the library' });
    fireEvent.focus(search);
    fireEvent.pointerEnter(search);
    expect(searchWarm).not.toHaveBeenCalled();
    fireEvent.click(search);
    expect(searchWarm).toHaveBeenCalled();
    vi.useRealTimers();
  });
  it('switches the existing theme control without opening an install card', () => {
    render(<LibraryShell>Page content</LibraryShell>);
    fireEvent.click(screen.getByRole('button', { name: 'Switch to dark theme' }));
    expect(document.documentElement).toHaveClass('dark');
    fireEvent.click(screen.getByRole('button', { name: 'Switch to light theme' }));
    expect(document.documentElement).not.toHaveClass('dark');
    expect(screen.queryByRole('dialog', { name: 'Install the app' })).not.toBeInTheDocument();
  });

  it('dismisses the phone drawer from its backdrop or close control', () => {
    vi.spyOn(window, 'matchMedia').mockImplementation(query => ({
      matches: query === '(max-width: 767px)', media: query, onchange: null,
      addListener: vi.fn(), removeListener: vi.fn(),
      addEventListener: vi.fn(), removeEventListener: vi.fn(), dispatchEvent: vi.fn(),
    }));
    render(<LibraryShell>Page content</LibraryShell>);
    const toggle = screen.getByRole('button', { name: 'Toggle class menu' });
    fireEvent.click(toggle);
    fireEvent.click(document.querySelector('.library-menu-backdrop') as HTMLElement);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(toggle);
    fireEvent.click(document.querySelector('.library-mobile-close') as HTMLElement);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveFocus();
  });

  it('closes the previous section on the first click of another section', () => {
    render(<LibraryShell>Page content</LibraryShell>);
    const nursery = screen.getByRole('button', { name: 'Nursery Section' });
    const primary = screen.getByRole('button', { name: 'Primary Section' });
    fireEvent.click(nursery);
    fireEvent.click(primary);
    expect(nursery).toHaveAttribute('aria-expanded', 'false');
    expect(primary).toHaveAttribute('aria-expanded', 'true');
  });

  it('switches nested menus without closing their parent and discards old descendants', () => {
    render(<LibraryShell>Page content</LibraryShell>);
    const nursery = screen.getByRole('button', { name: 'Nursery Section' });
    fireEvent.click(nursery);
    const baby = screen.getByRole('button', { name: 'Baby Class' });
    const middle = screen.getByRole('button', { name: 'Middle Class' });
    fireEvent.click(baby);
    fireEvent.click(screen.getByRole('button', { name: 'Past Papers' }));
    fireEvent.click(middle);
    expect(baby).toHaveAttribute('aria-expanded', 'false');
    expect(middle).toHaveAttribute('aria-expanded', 'true');
    expect(nursery).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(baby);
    expect(screen.getByRole('button', { name: 'Past Papers' })).toHaveAttribute('aria-expanded', 'false');
  });

  it('lets an active branch close and reopen with one click each', () => {
    location.pathname = '/BabyAllLessonNotes.html';
    render(<LibraryShell>Page content</LibraryShell>);
    const nursery = screen.getByRole('button', { name: 'Nursery Section' });
    for (let index = 0; index < 3; index += 1) {
      fireEvent.click(nursery);
      expect(nursery).toHaveAttribute('aria-expanded', 'false');
      fireEvent.click(nursery);
      expect(nursery).toHaveAttribute('aria-expanded', 'true');
      expect(screen.getByRole('button', { name: 'Baby Class' })).toHaveAttribute('aria-expanded', 'false');
    }
  });

  it('closes the selected branch immediately, including a current-page link', () => {
    location.pathname = '/BabyAllLessonNotes.html';
    render(<LibraryShell>Page content</LibraryShell>);
    fireEvent.click(screen.getByRole('link', { name: 'All Lesson Notes' }));
    expect(screen.getByRole('button', { name: 'Nursery Section' })).toHaveAttribute('aria-expanded', 'false');
  });

  it('starts with the desktop class menu closed and toggles it', () => {
    render(<LibraryShell>Page content</LibraryShell>);
    const toggle = screen.getByRole('button', { name: 'Toggle class menu' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes the phone menu on Escape and returns focus to its toggle', () => {
    vi.spyOn(window, 'matchMedia').mockImplementation(query => ({
      matches: query === '(max-width: 767px)', media: query, onchange: null,
      addListener: vi.fn(), removeListener: vi.fn(),
      addEventListener: vi.fn(), removeEventListener: vi.fn(), dispatchEvent: vi.fn(),
    }));
    render(<LibraryShell>Page content</LibraryShell>);
    const toggle = screen.getByRole('button', { name: 'Toggle class menu' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveFocus();
  });

  it('closes an open phone menu when the page changes', () => {
    vi.spyOn(window, 'matchMedia').mockImplementation(query => ({
      matches: query === '(max-width: 767px)', media: query, onchange: null,
      addListener: vi.fn(), removeListener: vi.fn(),
      addEventListener: vi.fn(), removeEventListener: vi.fn(), dispatchEvent: vi.fn(),
    }));
    const view = render(<LibraryShell>Page one</LibraryShell>);
    const toggle = screen.getByRole('button', { name: 'Toggle class menu' });
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    location.pathname = '/PrimaryFiveEnglishLessonNotes.html';
    view.rerender(<LibraryShell>Page two</LibraryShell>);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });
});
describe('In-app page links', () => {
  it('routes captured page links without reloading and maps /index.html to home', () => {
    routerMock.navigate.mockClear();
    render(<LibraryShell><a href="/p1.html">P1</a><a href="/index.html">Home page</a></LibraryShell>);
    expect(fireEvent.click(screen.getByText('P1'))).toBe(false);
    expect(routerMock.navigate).toHaveBeenLastCalledWith({ href: '/p1.html' });
    fireEvent.click(screen.getByText('Home page'));
    expect(routerMock.navigate).toHaveBeenLastCalledWith({ href: '/' });
  });
  it('sends Return links back through app history when there is any', () => {
    routerMock.history.back.mockClear(); routerMock.navigate.mockClear();
    window.history.replaceState({ __TSR_index: 2 }, '');
    render(<LibraryShell><a href="/index.html">Return to Homepage</a></LibraryShell>);
    fireEvent.click(screen.getByText('Return to Homepage'));
    expect(routerMock.history.back).toHaveBeenCalledTimes(1);
    expect(routerMock.navigate).not.toHaveBeenCalled();
    window.history.replaceState(null, '');
  });
});
