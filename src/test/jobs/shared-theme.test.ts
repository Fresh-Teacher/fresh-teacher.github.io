import { afterEach, expect, it } from 'vitest';
import { resolveSectionTheme, saveSectionTheme, syncSectionTheme, themeBootstrap } from '@/lib/theme';

afterEach(() => { localStorage.clear(); window.history.replaceState({}, '', '/'); document.documentElement.classList.remove('dark'); });
it.each(['jobs', 'bookshop'] as const)('%s starts light and remembers its own theme without changing the Library', section => {
  expect(resolveSectionTheme(section, null)).toBe('light');
  window.history.replaceState({}, '', `/${section}`);
  saveSectionTheme(section, 'dark');
  expect(document.documentElement.classList.contains('dark')).toBe(true);
  new Function(themeBootstrap)();
  expect(document.documentElement.classList.contains('dark')).toBe(true);
  window.history.replaceState({}, '', '/library');
  syncSectionTheme('library');
  expect(document.documentElement.classList.contains('dark')).toBe(false);
  window.history.replaceState({}, '', `/${section}`);
  syncSectionTheme(section);
  expect(document.documentElement.classList.contains('dark')).toBe(true);
  syncSectionTheme('library', 'light');
  expect(document.documentElement.classList.contains('dark')).toBe(true);
});
