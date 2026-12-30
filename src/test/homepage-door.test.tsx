import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Route } from '@/routes/library';
import christmasSongUrl from '@/assets/xmasong.mp3?url';
import { LibraryDoorAudio } from '@/components/library-door-audio';
import { SnowflakeToggle } from '@/components/navigation/snowflake-toggle';
import { SEASONAL_PREFERENCE_KEY, setSeasonalEnabled } from '@/lib/seasonal-preference';

const Index = Route.options.component!;

vi.mock('@tanstack/react-router', async importOriginal => {
  const original = await importOriginal<typeof import('@tanstack/react-router')>();
  return { ...original, Link: ({ to, params, children, 'aria-label': label }: { to: string; params?: { _splat: string }; children: import('react').ReactNode; 'aria-label'?: string }) => <a href={params ? `/${params._splat}` : to} aria-label={label}>{children}</a> };
});

beforeEach(() => { vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {}); });
afterEach(() => { cleanup(); setSeasonalEnabled(true); localStorage.clear(); sessionStorage.clear(); vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

function mountDoor() {
  vi.useFakeTimers();
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
  const { container } = render(<><LibraryDoorAudio /><Index /></>);
  const door = container.querySelector('.rope');
  const shelves = container.querySelector('.page-wrapper');
  if (!door || !shelves) throw new Error('Missing door or shelves');
  return { door, shelves };
}

describe('Homepage door gestures', () => {
  it('mounts the homepage ad as the door opens, never while closed', () => {
    const { door } = mountDoor();
    expect(document.querySelector('.library-ad')).toBeNull();
    fireEvent.click(door);
    expect(door).not.toHaveClass('door-settled');
    expect(document.querySelector('.library-ad')).not.toBeNull();
  });
  it('stops the festive song and restores the creak when the snowflake is switched off', () => {
    vi.setSystemTime(new Date(2026, 11, 25));
    const { door } = mountDoor();
    const control = render(<SnowflakeToggle />);
    const audio = document.getElementById('audiocracker') as HTMLAudioElement;
    fireEvent.click(door);
    expect(audio).toHaveAttribute('src', christmasSongUrl);
    audio.currentTime = 3;
    fireEvent.click(control.getByRole('button', { name: 'Turn off seasonal animation' }));
    expect(audio.pause).toHaveBeenCalledTimes(1);
    expect(audio.currentTime).toBe(0);
    expect(audio.getAttribute('src')).toContain('/door.mp3');
    fireEvent.click(control.getByRole('button', { name: 'Turn on seasonal animation' }));
    expect(audio).toHaveAttribute('src', christmasSongUrl);
    expect(audio.play).toHaveBeenCalledTimes(1);
  });

  it('uses the creak on reopening with a saved off choice and plays it on the door tap', () => {
    vi.setSystemTime(new Date(2026, 11, 25));
    localStorage.setItem(SEASONAL_PREFERENCE_KEY, 'off');
    const { door } = mountDoor();
    const audio = document.getElementById('audiocracker') as HTMLAudioElement;
    expect(audio.getAttribute('src')).toContain('/door.mp3');
    fireEvent.click(door);
    expect(audio.play).toHaveBeenCalledTimes(1);
    cleanup();
    render(<LibraryDoorAudio />);
    expect(document.getElementById('audiocracker')?.getAttribute('src')).toContain('/door.mp3');
  });

  it('keeps the normal creak outside Christmas even with seasonal effects enabled', () => {
    vi.setSystemTime(new Date(2027, 0, 6));
    mountDoor();
    act(() => { setSeasonalEnabled(false); setSeasonalEnabled(true); });
    expect(document.getElementById('audiocracker')?.getAttribute('src')).toContain('/door.mp3');
  });
  it('retains the same song and position when the homepage is replaced', () => {
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    const view = render(<><LibraryDoorAudio /><Index /></>);
    const audio = document.getElementById('audiocracker') as HTMLAudioElement;
    fireEvent.click(view.container.querySelector('.rope')!);
    audio.currentTime = 3;
    view.rerender(<><LibraryDoorAudio /><div>Class page</div></>);
    expect(document.getElementById('audiocracker')).toBe(audio);
    expect(audio.currentTime).toBe(3);
    expect(audio.play).toHaveBeenCalledTimes(1);
    expect(audio).toHaveAttribute('preload', 'none');
  });
  it.each([
    ['the first festive day', new Date(2026, 11, 18)],
    ['Christmas', new Date(2026, 11, 25)],
    ['the last festive day', new Date(2027, 0, 5)],
  ])('uses the Christmas song on %s', (_label, date) => {
    vi.setSystemTime(date);
    mountDoor();
    expect(document.getElementById('audiocracker')).toHaveAttribute('src', christmasSongUrl);
  });

  it.each([
    ['the day before the festive season', new Date(2026, 11, 17)],
    ['the day after the festive season', new Date(2027, 0, 6)],
  ])('keeps the door creak on %s', (_label, date) => {
    vi.setSystemTime(date);
    mountDoor();
    expect(document.getElementById('audiocracker')?.getAttribute('src')).toContain('/door.mp3');
  });

  it.each(['click', 'touchEnd'] as const)('plays the opening sound on %s even after an early playback attempt', (gesture) => {
    const { door } = mountDoor();
    const audio = document.getElementById('audiocracker');
    if (!(audio instanceof HTMLAudioElement)) throw new Error('Missing door audio');
    audio.setAttribute('data-early-played', '');
    fireEvent[gesture](door);
    expect(audio.play).toHaveBeenCalledTimes(1);
    expect(audio.hasAttribute('data-early-played')).toBe(false);
    fireEvent.click(door);
    expect(audio.play).toHaveBeenCalledTimes(1);
  });

  it('absorbs a touch gesture and opens on release without exposing books during the gesture', () => {
    const { door, shelves } = mountDoor();
    fireEvent.touchStart(door);
    fireEvent.touchMove(door);
    expect(door).not.toHaveClass('door-open');
    expect(shelves).toHaveAttribute('inert');
    expect(fireEvent.touchEnd(door)).toBe(false);
    expect(door).toHaveClass('door-open');
    expect(shelves).not.toHaveAttribute('inert');
  });

  it('waits for a completed mouse click rather than opening under a held pointer', () => {
    const { door } = mountDoor();
    fireEvent.pointerDown(door);
    expect(door).not.toHaveClass('door-open');
    fireEvent.click(door);
    expect(door).toHaveClass('door-open');
  });

  it('opens with the keyboard and plays the sound only once', () => {
    const { door } = mountDoor();
    // Native buttons synthesize a click for Enter and Space.
    fireEvent.click(door, { detail: 0 });
    fireEvent.click(door, { detail: 0 });
    expect(sessionStorage.getItem('library-door-open')).toBe('1');
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(1);
  });

  it('restores an opened session without replaying the sound or blocking the shelves', () => {
    sessionStorage.setItem('library-door-open', '1');
    const { door, shelves } = mountDoor();
    expect(door).toHaveClass('door-open', 'door-settled');
    expect(shelves).not.toHaveAttribute('inert');
    expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
  });

  it('remembers opening the library and releases the curtains after two seconds', () => {
    const { door } = mountDoor();
    fireEvent.click(door);
    expect(sessionStorage.getItem('library-door-open')).toBe('1');
    act(() => vi.advanceTimersByTime(1999));
    expect(door).not.toHaveClass('door-settled');
    act(() => vi.advanceTimersByTime(1));
    expect(door).toHaveClass('door-settled');
  });

  it('settles immediately when reduced motion is requested', () => {
    const { door } = mountDoor();
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    fireEvent.click(door);
    act(() => vi.advanceTimersByTime(0));
    expect(door).toHaveClass('door-settled');
  });
});