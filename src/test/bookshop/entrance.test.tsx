import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BookshopClassShelves } from '@/components/bookshop/class-shelves';

vi.mock('@tanstack/react-router', () => ({
  Link: ({ children }: { children: import('react').ReactNode }) => <a>{children}</a>,
}));
vi.mock('@/lib/route-stylesheets', () => ({ useRouteStylesheets: () => true }));

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
});
afterEach(() => { cleanup(); sessionStorage.clear(); vi.useRealTimers(); vi.unstubAllGlobals(); });

function mount() {
  const view = render(<BookshopClassShelves />);
  const door = view.container.querySelector('.rope');
  const shelves = view.container.querySelector('.page-wrapper');
  if (!door || !shelves) throw new Error('Missing Bookshop entrance');
  return { door, shelves };
}

describe('Library-style Bookshop entrance', () => {
  it('keeps shelves inactive until a completed door gesture, then opens only once', () => {
    const { door, shelves } = mount();
    fireEvent.touchStart(door);
    expect(shelves).toHaveAttribute('inert');
    fireEvent.touchEnd(door);
    expect(shelves).not.toHaveAttribute('inert');
    expect(sessionStorage.getItem('bookshop-door-open')).toBe('1');
    expect(sessionStorage.getItem('library-door-open')).toBeNull();
    act(() => vi.advanceTimersByTime(2000));
    expect(door).toHaveClass('door-settled');
  });
  it('restores its opened entrance without opening the free Library entrance', () => {
    sessionStorage.setItem('bookshop-door-open', '1');
    const { door, shelves } = mount();
    expect(door).toHaveClass('door-open', 'door-settled');
    expect(shelves).not.toHaveAttribute('inert');
    expect(sessionStorage.getItem('library-door-open')).toBeNull();
  });
});
