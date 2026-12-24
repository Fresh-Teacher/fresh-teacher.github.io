export type Theme = 'light' | 'dark';
export const THEME_KEY = 'ft-theme';

export type ThemeSection = 'library' | 'television' | 'radio' | 'games';
const sectionKeys = { library: THEME_KEY, television: 'freshflix-theme', radio: 'ugatunes-theme', games: 'fresh-games-theme' };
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
  const active: ThemeSection = path === '/freshflix' || path.startsWith('/freshflix/') ? 'television'
    : path === '/radio' || path.startsWith('/radio/') ? 'radio'
    : path === '/games' || path.startsWith('/games/') ? 'games' : 'library';
  if (section !== active) return;
  // Fresh Games carries its own light/dark switch (data-theme), never the shared dark class.
  if (section === 'games') {
    document.documentElement.classList.remove('dark', 'radio-light');
    document.documentElement.style.colorScheme = '';
    return;
  }
  document.documentElement.classList.toggle('dark', theme === 'dark');
  document.documentElement.classList.toggle('radio-light', section === 'radio' && theme === 'light');
  document.documentElement.style.colorScheme = theme;
}
// One section-aware decision before first paint; never apply the Library theme to TV or Radio.
export const themeBootstrap = `(function(){var p=location.pathname;if(p==='/games'||p.indexOf('/games/')===0){document.documentElement.classList.remove('dark','radio-light');return;}var s=p==='/freshflix'||p.indexOf('/freshflix/')===0?'television':p==='/radio'||p.indexOf('/radio/')===0?'radio':'library';var k=s==='television'?'freshflix-theme':s==='radio'?'ugatunes-theme':'ft-theme';var t=null;try{t=localStorage.getItem(k);}catch(e){}var d=t==='dark'||(t!=='light'&&s!=='library');document.documentElement.classList.toggle('dark',d);document.documentElement.classList.toggle('radio-light',s==='radio'&&!d);document.documentElement.style.colorScheme=d?'dark':'light';})();`;

export function applyTheme(theme: Theme) {
  syncSectionTheme('library', theme);
  try { localStorage.setItem(THEME_KEY, theme); } catch { /* storage unavailable */ }
}

export const nextTheme = (theme: Theme): Theme => (theme === 'dark' ? 'light' : 'dark');
