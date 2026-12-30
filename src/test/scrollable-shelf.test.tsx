import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ScrollableShelf } from '@/components/ScrollableShelf';

afterEach(cleanup);
function setup() {
  render(<ScrollableShelf title="Movies" className="rail"><a href="#movie">Movie</a></ScrollableShelf>);
  const rail = screen.getByRole('region', { name: 'Movies' });
  Object.defineProperties(rail, { clientWidth: { value: 500 }, scrollWidth: { value: 1500 }, scrollLeft: { value: 0, writable: true } });
  const scrollBy = vi.fn();
  rail.scrollBy = scrollBy;
  fireEvent.scroll(rail);
  return { rail, scrollBy };
}
describe('category shelf navigation', () => {
  it('scrolls forward and backward independently with explicit controls', () => {
    const { rail, scrollBy } = setup();
    expect(screen.getByRole('button', { name: 'Previous Movies' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'More Movies' }));
    expect(scrollBy).toHaveBeenCalledWith({ left: 400, behavior: 'smooth' });
    rail.scrollLeft = 400;
    fireEvent.scroll(rail);
    fireEvent.click(screen.getByRole('button', { name: 'Previous Movies' }));
    expect(scrollBy).toHaveBeenCalledWith({ left: -400, behavior: 'smooth' });
  });
  it('disables forward navigation at the last card', () => {
    const { rail } = setup();
    rail.scrollLeft = 1000;
    fireEvent.scroll(rail);
    expect(screen.getByRole('button', { name: 'More Movies' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Previous Movies' })).toBeEnabled();
  });
  it('supports keyboard navigation without intercepting card interactions', () => {
    const { rail, scrollBy } = setup();
    fireEvent.keyDown(rail, { key: 'ArrowRight' });
    expect(scrollBy).toHaveBeenCalledWith({ left: 400, behavior: 'smooth' });
    scrollBy.mockClear();
    fireEvent.keyDown(screen.getByRole('link'), { key: 'ArrowRight' });
    expect(scrollBy).not.toHaveBeenCalled();
  });
});