import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ChristmasOverlay, preferSteadyDecoration } from '@/components/christmas-overlay';
import { SnowflakeToggle } from '@/components/navigation/snowflake-toggle';
import { SEASONAL_PREFERENCE_KEY, setSeasonalEnabled } from '@/lib/seasonal-preference';

afterEach(() => { cleanup(); setSeasonalEnabled(true); localStorage.clear(); document.querySelector('.wooden-top-bar')?.remove(); vi.useRealTimers(); vi.restoreAllMocks(); });

describe('Christmas decoration motion', () => {
  function setup(reduced: boolean, date = new Date(2026, 11, 20)) {
    // The computer running the test must not decide whether the snow moves.
    if (!vi.isMockFunction(Object.getOwnPropertyDescriptor(navigator, 'hardwareConcurrency')?.get)) vi.spyOn(navigator, 'hardwareConcurrency', 'get').mockReturnValue(8);
    vi.useFakeTimers();
    vi.setSystemTime(date);
    vi.spyOn(window, 'matchMedia').mockReturnValue({
      matches: reduced, media: '(prefers-reduced-motion: reduce)', onchange: null,
      addListener: vi.fn(), removeListener: vi.fn(), addEventListener: vi.fn(),
      removeEventListener: vi.fn(), dispatchEvent: vi.fn(),
    });
    const context = { setTransform: vi.fn(), clearRect: vi.fn(), beginPath: vi.fn(),
      moveTo: vi.fn(), lineTo: vi.fn(), stroke: vi.fn(), fillRect: vi.fn(),
      ellipse: vi.fn(), fill: vi.fn(), arc: vi.fn(), save: vi.fn(),
      restore: vi.fn(), rect: vi.fn(), clip: vi.fn(), closePath: vi.fn(),
      drawImage: vi.fn(), translate: vi.fn(), rotate: vi.fn(),
      createRadialGradient: vi.fn(() => ({ addColorStop: vi.fn() })) };
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context as unknown as CanvasRenderingContext2D);
    const animation = vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(1);
    const bar = document.createElement('header');
    bar.className = 'wooden-top-bar';
    vi.spyOn(bar, 'getBoundingClientRect').mockReturnValue({ left: 0, right: 360, top: 0, bottom: 80, width: 360, height: 80, x: 0, y: 0, toJSON: () => ({}) });
    document.body.append(bar);
    render(<ChristmasOverlay />);
    return { context, animation };
  }
  it('animates snow by default', () => {
    const { context, animation } = setup(false);
    expect(animation).toHaveBeenCalled();
    expect(context.arc).toHaveBeenCalled();
  });
  it('switches decoration off and on across every mounted control', () => {
    setup(false);
    render(<><SnowflakeToggle /><SnowflakeToggle /></>);
    fireEvent.click(screen.getAllByRole('button', { name: 'Turn off seasonal animation' })[0]!);
    expect(screen.queryByTestId('christmas-decoration')).toBeNull();
    expect(screen.getAllByRole('button', { name: 'Turn on seasonal animation' })).toHaveLength(2);
    expect(localStorage.getItem(SEASONAL_PREFERENCE_KEY)).toBe('off');
    fireEvent.click(screen.getAllByRole('button', { name: 'Turn on seasonal animation' })[1]!);
    expect(screen.getByTestId('christmas-decoration')).toBeTruthy();
    expect(localStorage.getItem(SEASONAL_PREFERENCE_KEY)).toBe('on');
  });
  it('restores an off preference after remounting', () => {
    localStorage.setItem(SEASONAL_PREFERENCE_KEY, 'off');
    setup(false);
    expect(screen.queryByTestId('christmas-decoration')).toBeNull();
    cleanup();
    render(<ChristmasOverlay />);
    expect(screen.queryByTestId('christmas-decoration')).toBeNull();
  });
  it('hides the switch after January 5, even while a page stays open', () => {
    setup(false, new Date(2027, 0, 5, 23, 59, 30));
    render(<SnowflakeToggle />);
    expect(screen.getByRole('button', { name: 'Turn off seasonal animation' })).toBeTruthy();
    act(() => { vi.advanceTimersByTime(60_000); });
    expect(screen.queryByRole('button', { name: 'Turn off seasonal animation' })).toBeNull();
    expect(screen.queryByTestId('christmas-decoration')).toBeNull();
  });
  it('hides outside celebrations and returns when the next season begins', () => {
    setup(false, new Date(2026, 11, 17, 23, 59, 30));
    render(<SnowflakeToggle />);
    expect(screen.queryByRole('button', { name: 'Turn off seasonal animation' })).toBeNull();
    act(() => { vi.advanceTimersByTime(60_000); });
    expect(screen.getByRole('button', { name: 'Turn off seasonal animation' })).toBeTruthy();
  });
  it('keeps the switch available for the existing Eid decoration', () => {
    setup(false, new Date(2026, 2, 20, 12));
    render(<SnowflakeToggle />);
    expect(screen.getByRole('button', { name: 'Turn off seasonal animation' })).toBeTruthy();
  });
  it('cancels the pending animation frame when switched off', () => {
    const cancel = vi.spyOn(window, 'cancelAnimationFrame');
    setup(false);
    act(() => setSeasonalEnabled(false));
    expect(cancel).toHaveBeenCalledWith(1);
  });
  it('keeps steady lights and no snowfall for reduced motion', () => {
    const { context, animation } = setup(true);
    expect(context.fillRect).toHaveBeenCalled();
    expect(context.rotate).not.toHaveBeenCalled();
    expect(context.drawImage).toHaveBeenCalled();
    expect(context.clip).not.toHaveBeenCalled();
    expect(animation).not.toHaveBeenCalled();
  });
  it('keeps decoration steady on a low-cost phone even without reduced motion', () => {
    vi.spyOn(navigator, 'hardwareConcurrency', 'get').mockReturnValue(4);
    const { animation } = setup(false);
    expect(animation).not.toHaveBeenCalled();
  });
  it('draws Eid lanterns and crescents with animated golden particles', () => {
    const { context, animation } = setup(false, new Date(2026, 2, 20, 12));
    expect(document.querySelector('canvas')?.getAttribute('data-celebration')).toBe('eid-al-fitr');
    expect(context.closePath).toHaveBeenCalled();
    expect(animation).toHaveBeenCalled();
  });
  it('keeps Eid ornaments steady for reduced motion', () => {
    const { context, animation } = setup(true, new Date(2026, 4, 27, 12));
    expect(document.querySelector('canvas')?.getAttribute('data-celebration')).toBe('eid-al-adha');
    expect(context.closePath).toHaveBeenCalled();
    expect(animation).not.toHaveBeenCalled();
  });
});

describe('Low-resource decoration policy', () => {
  it('honours Save-Data', () => { expect(preferSteadyDecoration({ connection: { saveData: true }, hardwareConcurrency: 8 })).toBe(true); });
  it('uses steady artwork on phones with at most 2 GB RAM', () => { expect(preferSteadyDecoration({ deviceMemory: 2, hardwareConcurrency: 8 })).toBe(true); });
  it('uses steady artwork on devices with at most four logical cores', () => { expect(preferSteadyDecoration({ hardwareConcurrency: 4 })).toBe(true); });
  it('retains normal animation when no constrained-device hints are available', () => { expect(preferSteadyDecoration({})).toBe(false); });
  it('retains normal animation on more capable devices', () => { expect(preferSteadyDecoration({ hardwareConcurrency: 8, deviceMemory: 8, connection: { saveData: false } })).toBe(false); });
});
