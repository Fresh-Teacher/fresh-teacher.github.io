import { afterEach, describe, expect, it } from 'vitest';
import { resolveSectionTheme, syncSectionTheme, themeBootstrap } from '@/lib/theme';

afterEach(() => { localStorage.clear(); window.history.replaceState({}, '', '/'); });
describe('Section-specific theme rules', () => {
  it('defaults the Library to light', () => { expect(resolveSectionTheme('library', null)).toBe('light'); });
  it('defaults Fresh TV to dark', () => { expect(resolveSectionTheme('television', null)).toBe('dark'); });
  it('defaults Fresh Radio to dark', () => { expect(resolveSectionTheme('radio', null)).toBe('dark'); });
  it('honours each explicit toggle independently on navigation', () => {
    localStorage.setItem('ft-theme', 'dark');
    localStorage.setItem('freshflix-theme', 'light');
    localStorage.setItem('ugatunes-theme', 'light');
    window.history.replaceState({}, '', '/freshflix');
    syncSectionTheme('television');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    window.history.replaceState({}, '', '/radio');
    syncSectionTheme('radio');
    expect(document.documentElement.classList.contains('radio-light')).toBe(true);
    window.history.replaceState({}, '', '/');
    syncSectionTheme('library');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(document.documentElement.classList.contains('radio-light')).toBe(false);
  });
  it('ignores retained outgoing section effects after navigation', () => {
    window.history.replaceState({}, '', '/');
    syncSectionTheme('library');
    syncSectionTheme('radio', 'dark');
    syncSectionTheme('television', 'dark');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    window.history.replaceState({}, '', '/freshflix');
    syncSectionTheme('television');
    syncSectionTheme('library', 'light');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });
  it.each([['/', false], ['/freshflix', true], ['/freshflix/movie/1', true], ['/radio', true]])('sets the default before first paint at %s', (path, dark) => {
    window.history.replaceState({}, '', path as string);
    new Function(themeBootstrap)();
    expect(document.documentElement.classList.contains('dark')).toBe(dark);
  });
  it('keeps the shared dark class off Fresh Games, whatever the other sections chose', () => {
    localStorage.setItem('ft-theme', 'dark');
    window.history.replaceState({}, '', '/');
    syncSectionTheme('library');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    window.history.replaceState({}, '', '/games/game/tetris');
    syncSectionTheme('library');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    syncSectionTheme('games');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });
});

it.each([['/music', 'fresh-music-theme', 'music'], ['/tv', 'fresh-tv-theme', 'tv'], ['/tube', 'freshtube-theme', 'tube']] as const)('keeps %s theme independent before and after hydration', (path, key, section) => {
  localStorage.setItem('ft-theme', 'dark'); localStorage.setItem('freshflix-theme', 'dark'); localStorage.setItem('ugatunes-theme', 'dark');
  localStorage.setItem(key, 'light');
  window.history.replaceState({}, '', path);
  new Function(themeBootstrap)();
  expect(document.documentElement.classList.contains('dark')).toBe(false);
  syncSectionTheme(section);
  expect(document.documentElement.classList.contains('dark')).toBe(false);
  syncSectionTheme('radio', 'dark');
  expect(document.documentElement.classList.contains('dark')).toBe(false);
});
