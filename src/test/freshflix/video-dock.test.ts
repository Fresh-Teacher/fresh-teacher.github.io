import { afterEach, expect, it } from 'vitest';
import { closeDock, dockOnLeave, openDock, peekDock, rememberHref, takeDockTime, updateDockTime, type DockItem } from '@/lib/freshflix/video-dock';

const movie: DockItem = { kind: 'movie', src: 'https://example.com/movie.mp4', title: 'Movie', youtube: false, time: 12, href: '/freshflix/movie/1', path: '/freshflix/movie/1' };

afterEach(() => { closeDock(); window.history.replaceState(null, '', '/'); });

it('only docks active playback after leaving the full player page', () => {
  window.history.replaceState(null, '', '/freshflix/movie/1');
  const path = rememberHref();
  dockOnLeave(path, true, () => movie);
  expect(peekDock()).toBeNull();
  window.history.replaceState(null, '', '/radio');
  dockOnLeave(path, false, () => movie);
  expect(peekDock()).toBeNull();
  dockOnLeave(path, true, () => movie);
  expect(peekDock()).toEqual(movie);
});

it('resumes the matching movie at its latest position and closes the dock', () => {
  openDock(movie);
  updateDockTime(42);
  expect(takeDockTime('https://example.com/other.mp4')).toBeUndefined();
  expect(peekDock()).not.toBeNull();
  expect(takeDockTime(movie.src)).toBe(42);
  expect(peekDock()).toBeNull();
});

it('closing the mini player clears its playback item', () => {
  openDock(movie);
  closeDock();
  expect(peekDock()).toBeNull();
});