import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ChristmasOverlay } from '@/components/christmas-overlay';

afterEach(() => { cleanup(); document.querySelector('.wooden-top-bar')?.remove(); vi.useRealTimers(); vi.restoreAllMocks(); });

describe('Christmas decoration motion', () => {
  function setup(reduced: boolean, date = new Date(2026, 11, 20)) {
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
  it('animates snow without needing a visitor control', () => {
    const { context, animation } = setup(false);
    expect(animation).toHaveBeenCalled();
    expect(context.arc).toHaveBeenCalled();
  });
  it('keeps steady lights and no snowfall for reduced motion', () => {
    const { context, animation } = setup(true);
    expect(context.fillRect).toHaveBeenCalled();
    expect(context.rotate).not.toHaveBeenCalled();
    expect(context.drawImage).toHaveBeenCalled();
    expect(context.clip).not.toHaveBeenCalled();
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
