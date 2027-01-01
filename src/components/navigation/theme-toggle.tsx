import { useLayoutEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { nextTheme, readSectionTheme, syncSectionTheme, saveSectionTheme, type Theme, type ThemeSection } from '@/lib/theme';

export function ThemeToggle({ section = 'library' }: { section?: ThemeSection }) {
  const [theme, setTheme] = useState<Theme>('light');
  useLayoutEffect(() => {
    const initial = readSectionTheme(section);
    syncSectionTheme(section, initial);
    setTheme(initial);
  }, [section]);
  const label = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
  return <Button variant="source" size="source" className="library-install-control library-theme-control" aria-label={label} title={label} onClick={() => { const t = nextTheme(theme); saveSectionTheme(section, t); setTheme(t); }}>
    <span aria-hidden="true">{theme === 'dark' ? '🌚' : '🌞'}</span>
  </Button>;
}
