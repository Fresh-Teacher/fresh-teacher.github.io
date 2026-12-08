import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LiveTvCarousel } from '@/components/freshflix/LiveTvCarousel';

const carousel = vi.hoisted(() => {
  const api = { selectedScrollSnap: () => 0, scrollNext: vi.fn(), scrollPrev: vi.fn(), scrollTo: vi.fn(), on: vi.fn(), off: vi.fn() };
  api.on.mockReturnValue(api);
  api.off.mockReturnValue(api);
  return { api };
});
vi.mock('embla-carousel-react', () => ({ default: () => [vi.fn(), carousel.api] }));
vi.mock('@tanstack/react-router', () => ({ Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a> }));

function motion(reduced: boolean) {
  vi.stubGlobal('matchMedia', () => ({ matches: reduced, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
}

describe('Live TV carousel rotation', () => {
  afterEach(() => { vi.useRealTimers(); vi.clearAllMocks(); vi.unstubAllGlobals(); });
  it('starts paused for reduced-motion visitors', () => {
    vi.useFakeTimers(); motion(true);
    render(<LiveTvCarousel />);
    act(() => vi.advanceTimersByTime(14000));
    expect(carousel.api.scrollNext).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Play channel carousel' }));
    act(() => vi.advanceTimersByTime(7000));
    expect(carousel.api.scrollNext).toHaveBeenCalledTimes(1);
  });
  it('stops automatic advancement when paused', () => {
    vi.useFakeTimers(); motion(false);
    render(<LiveTvCarousel />);
    act(() => vi.advanceTimersByTime(7000));
    expect(carousel.api.scrollNext).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Pause channel carousel' }));
    act(() => vi.advanceTimersByTime(14000));
    expect(carousel.api.scrollNext).toHaveBeenCalledTimes(1);
  });
  it('stops rotation when a channel is chosen manually', () => {
    vi.useFakeTimers(); motion(false);
    render(<LiveTvCarousel />);
    fireEvent.click(screen.getByRole('button', { name: 'Go to TV West' }));
    expect(carousel.api.scrollTo).toHaveBeenCalledWith(1);
    act(() => vi.advanceTimersByTime(14000));
    expect(carousel.api.scrollNext).not.toHaveBeenCalled();
  });
});
