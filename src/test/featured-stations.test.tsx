import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FeaturedStations } from '@/components/shared/FeaturedStations';

const stations = ['CBS Emmanduso', 'Galaxy FM'].map((title, i) => ({ id: String(i), title, logo: '', location: 'Kampala', detail: 'Luganda', scheduled: false, action: <button>Listen live</button> }));
function motion(reduced: boolean) { vi.stubGlobal('matchMedia', () => ({ matches: reduced, addEventListener: vi.fn(), removeEventListener: vi.fn() })); }
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });
describe('Local station featured browsing', () => {
  it('keeps reduced-motion browsing still and permits choosing a station', () => {
    vi.useFakeTimers(); motion(true);
    render(<FeaturedStations stations={stations} label="Fresh Radio" />);
    act(() => vi.advanceTimersByTime(14000));
    expect(screen.getByRole('heading', { name: 'CBS Emmanduso' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Show Galaxy FM' }));
    expect(screen.getByRole('heading', { name: 'Galaxy FM' })).toBeInTheDocument();
  });
  it('advances then stops when visitors pause', () => {
    vi.useFakeTimers(); motion(false);
    render(<FeaturedStations stations={stations} label="Fresh Radio" />);
    act(() => vi.advanceTimersByTime(7000));
    expect(screen.getByRole('heading', { name: 'Galaxy FM' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Pause featured stations' }));
    act(() => vi.advanceTimersByTime(7000));
    expect(screen.getByRole('heading', { name: 'Galaxy FM' })).toBeInTheDocument();
  });
  it('allows horizontal swipes and ignores vertical scrolling', () => {
    motion(true);
    class Pointer extends MouseEvent { pointerId = 1; isPrimary = true; }
    vi.stubGlobal('PointerEvent', Pointer);
    render(<FeaturedStations stations={stations} label="Fresh Radio" />);
    const area = screen.getByRole('region', { name: 'Featured Fresh Radio' });
    fireEvent.pointerDown(area, { clientX: 250, clientY: 200 });
    fireEvent.pointerUp(area, { clientX: 100, clientY: 205 });
    expect(screen.getByRole('heading', { name: 'Galaxy FM' })).toBeInTheDocument();
    fireEvent.pointerDown(area, { clientX: 100, clientY: 200 });
    fireEvent.pointerUp(area, { clientX: 160, clientY: 350 });
    expect(screen.getByRole('heading', { name: 'Galaxy FM' })).toBeInTheDocument();
  });
  it.each(['lesson', 'song'])('keeps featured %ss still with reduced motion and stops after a swipe', itemLabel => {
    vi.useFakeTimers(); motion(true);
    class Pointer extends MouseEvent { pointerId = 1; isPrimary = true; }
    vi.stubGlobal('PointerEvent', Pointer);
    const items = stations.map(item => ({ ...item, metadata: 'Featured content' }));
    render(<FeaturedStations stations={items} label="Content" backdrop itemLabel={itemLabel} />);
    act(() => vi.advanceTimersByTime(14000));
    expect(screen.getByRole('heading', { name: 'CBS Emmanduso' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: `Play featured ${itemLabel}s` }));
    const area = screen.getByRole('region', { name: 'Featured Content' });
    fireEvent.pointerDown(area, { clientX: 250, clientY: 200 });
    fireEvent.pointerUp(area, { clientX: 100, clientY: 205 });
    act(() => vi.advanceTimersByTime(14000));
    expect(screen.getByRole('heading', { name: 'Galaxy FM' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: `Play featured ${itemLabel}s` })).toBeInTheDocument();
    expect(document.querySelector('video')).toBeNull();
  });
});