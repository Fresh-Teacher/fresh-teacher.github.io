import { useEffect, useState } from 'react';
import { ArrowUp, Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';

// Only a device preference is stored here; music and catalog data stay unchanged.
export function ThemeToggle() {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  useEffect(() => {
    let initial: 'dark' | 'light' = 'dark';
    try {
      const saved = localStorage.getItem('ugatunes-theme');
      if (saved === 'light' || saved === 'dark') initial = saved;
    } catch { /* Storage can be disabled; switching still works. */ }
    setTheme(initial);
    document.documentElement.classList.toggle('radio-light', initial === 'light');
  }, []);
  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.classList.toggle('radio-light', next === 'light');
    try { localStorage.setItem('ugatunes-theme', next); } catch { /* Optional preference persistence. */ }
  };
  const label = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
  return <Button variant="ghost" size="icon" className="shrink-0" onClick={toggle} aria-label={label} title={label}>
    {theme === 'dark' ? <Sun /> : <Moon />}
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