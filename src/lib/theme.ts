export type Theme = 'light' | 'dark';
export const THEME_KEY = 'ft-theme';

export type ThemeSection = 'library' | 'television' | 'radio' | 'music' | 'tv' | 'tube' | 'games' | 'bookshop';
const sectionKeys = { library: THEME_KEY, television: 'freshflix-theme', radio: 'ugatunes-theme', music: 'fresh-music-theme', tv: 'fresh-tv-theme', tube: 'freshtube-theme', games: 'fresh-games-theme', bookshop: 'fresh-bookshop-theme' };
export function resolveSectionTheme(section: ThemeSection, saved: string | null): Theme {
  return saved === 'light' || saved === 'dark' ? saved : section === 'library' ? 'light' : 'dark';
}
export function readSectionTheme(section: ThemeSection): Theme {
  let saved: string | null = null;
  try { saved = localStorage.getItem(sectionKeys[section]); } catch { /* Defaults work without storage. */ }
  return resolveSectionTheme(section, saved);
}
export function syncSectionTheme(section: ThemeSection, theme = readSectionTheme(section)) {
  // Router suspense may retain/reveal an outgoing section after the URL changed.
  // Its effects must never overwrite the incoming section's appearance.
  const path = window.location.pathname;
  const active = themeSectionForPath(path);
  if (section !== active) return;
  // Fresh Games carries its own light/dark switch (data-theme) and the Bookshop is always light: neither takes the shared dark class.
  if (section === 'games' || section === 'bookshop') {
    document.documentElement.classList.remove('dark', 'radio-light');
    document.documentElement.style.colorScheme = '';
    return;
  }
  document.documentElement.classList.toggle('dark', theme === 'dark');
  document.documentElement.classList.toggle('radio-light', (section === 'radio' || section === 'music') && theme === 'light');
  document.documentElement.style.colorScheme = theme;
}
// One section-aware decision before first paint; never apply the Library theme to TV or Radio.
export function themeSectionForPath(path: string): ThemeSection {
  if (/^\/freshflix(?:\/|$)/.test(path)) return 'television';
  if (/^\/radio(?:\/|$)/.test(path)) return 'radio';
  if (/^\/music(?:\/|$)/.test(path)) return 'music';
  if (/^\/tv(?:\/|$)/.test(path)) return 'tv';
  if (/^\/tube(?:\/|$)/.test(path)) return 'tube';
  if (/^\/games(?:\/|$)/.test(path)) return 'games';
  if (/^\/bookshop(?:\/|$)/.test(path)) return 'bookshop';
  return 'library';
}
export const themeBootstrap = `(function(){var p=location.pathname;var sections=${JSON.stringify(sectionKeys)};var s=p.split('/')[1];s=s==='freshflix'?'television':Object.prototype.hasOwnProperty.call(sections,s)?s:'library';if(s==='games'||s==='bookshop'){document.documentElement.classList.remove('dark','radio-light');return;}var t=null;try{t=localStorage.getItem(sections[s]);}catch(e){}var d=t==='dark'||(t!=='light'&&s!=='library');document.documentElement.classList.toggle('dark',d);document.documentElement.classList.toggle('radio-light',(s==='radio'||s==='music')&&!d);document.documentElement.style.colorScheme=d?'dark':'light';})();`;


export function applyTheme(theme: Theme) {
  syncSectionTheme('library', theme);
  try { localStorage.setItem(THEME_KEY, theme); } catch { /* storage unavailable */ }
}

export const nextTheme = (theme: Theme): Theme => (theme === 'dark' ? 'light' : 'dark');
