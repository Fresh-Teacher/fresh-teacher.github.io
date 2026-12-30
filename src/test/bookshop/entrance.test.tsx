import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BookshopClassShelves } from '@/components/bookshop/class-shelves';
import { LibraryHomepage } from '@/components/library-homepage';
vi.mock('@/lib/route-stylesheets', () => ({ useRouteStylesheets: vi.fn() }));
vi.mock('@tanstack/react-router', () => ({ Link: ({ to, search, children, preload: _preload, params: _params, ...props }: { to: string; search?: Record<string, unknown>; children: import('react').ReactNode; preload?: boolean; params?: unknown }) => <a {...props} href={`${to}${search ? `?${new URLSearchParams(Object.entries(search).map(([k,v]) => [k, String(v)]))}` : ''}`}>{children}</a> }));
beforeEach(() => { vi.useFakeTimers(); vi.stubGlobal('matchMedia', () => ({ matches: false })); vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(); });
afterEach(() => { cleanup(); sessionStorage.clear(); vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
describe('Bookshop Library entrance replica', () => {
  it('uses exactly the Library images, not broken remix-relative entrance assets', () => {
    const shop = render(<BookshopClassShelves />);
    const images = Array.from(shop.container.querySelectorAll<HTMLImageElement>('img:not(.shelf-img)')).map(img => img.src);
    shop.unmount();
    const library = render(<LibraryHomepage />);
    expect(images).toEqual(Array.from(library.container.querySelectorAll<HTMLImageElement>('img:not(.shelf-img)')).map(img => img.src));
  });
  it('opens on touch release, plays once and remembers only the Bookshop session', () => {
    const view = render(<><audio id="audiocracker" /><BookshopClassShelves /></>);
    const door = view.container.querySelector('.rope')!;
    const shelves = view.container.querySelector('.page-wrapper')!;
    fireEvent.touchStart(door);
    expect(shelves).toHaveAttribute('inert');
    fireEvent.touchEnd(door);
    fireEvent.click(door);
    expect(shelves).not.toHaveAttribute('inert');
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(1);
    expect(sessionStorage.getItem('bookshop-door-open')).toBe('1');
    expect(sessionStorage.getItem('library-door-open')).toBeNull();
    act(() => vi.advanceTimersByTime(2000));
    expect(door).toHaveClass('door-settled');
  });
  it('restores an open entrance and keeps class links inside the Bookshop', () => {
    sessionStorage.setItem('bookshop-door-open', '1');
    const view = render(<BookshopClassShelves />);
    expect(view.container.querySelector('.rope')).toHaveClass('door-settled');
    expect(view.getAllByRole('link', { name: 'Shop Primary One books' })[0]).toHaveAttribute('href', '/bookshop/shop/primary?class=P1&page=1');
    expect(view.container.querySelector('.library-intro')).toBeNull();
    expect(view.container.querySelector('.library-ad')).toBeNull();
  });
});
