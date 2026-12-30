import { readSectionTheme, syncSectionTheme, type ThemeSection } from '@/lib/theme';
import { useEffect, useLayoutEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { Button } from '@/components/ui/button';

// Only a device preference is stored here; music and catalog data stay unchanged.
export function ThemeToggle({ section = 'radio' }: { section?: ThemeSection }) {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  useLayoutEffect(() => {
    const initial = readSectionTheme(section);
    setTheme(initial);
    syncSectionTheme(section, initial);
  }, [section]);
  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    syncSectionTheme(section, next);
    try { localStorage.setItem(section === 'music' ? 'fresh-music-theme' : section === 'tv' ? 'fresh-tv-theme' : section === 'tube' ? 'freshtube-theme' : 'ugatunes-theme', next); } catch { /* Optional preference persistence. */ }
  };
  const label = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
  return <Button variant="ghost" size="icon" className="library-install-control library-theme-control" onClick={toggle} aria-label={label} title={label}>
    <span aria-hidden="true">{theme === 'dark' ? '🌚' : '🌞'}</span>
  </Button>;
}

export function BackToTop() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const update = () => setVisible(window.scrollY > 300);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);
  if (!visible) return null;
  return <Button variant="default" size="icon" className="back-to-top" aria-label="Back to top" title="Back to top" onClick={() => {
    window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }}><ArrowUp className="back-to-top-arrow" /></Button>;
}