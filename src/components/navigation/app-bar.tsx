import { memo, useEffect, useRef, useState, type RefObject } from 'react';
import { Menu, Search } from 'lucide-react';
import { Link } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { BrandSlogan } from '@/components/shared/brand-slogan';
import { ThemeToggle } from './theme-toggle';
import { QuickSearch } from './quick-search';
import { preloadLibrarySearch } from '@/lib/library-search';
import { WoodenTopBar } from './wooden-top-bar';
import { SearchShortcut } from './search-shortcut';

interface AppBarProps {
  preloadSearch?: boolean;
  triggerRef: RefObject<HTMLButtonElement | null>;
  menuExpanded: boolean;
  installOpen: boolean;
  onToggleMenu: () => void;
  onToggleInstall: () => void;
  onCloseInstall: () => void;
}

export const AppBar = memo(function AppBar({ triggerRef, menuExpanded, installOpen, onToggleMenu, onToggleInstall, onCloseInstall, preloadSearch = true }: AppBarProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const searchTrigger = useRef<HTMLButtonElement>(null);
  const [shortcut, setShortcut] = useState('Ctrl K');
  const warmSearch = () => { void preloadLibrarySearch().catch(() => undefined); };
  const warmSearchOnIntent = () => { if (preloadSearch) warmSearch(); };
  useEffect(() => { setShortcut(/Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K'); }, []);
  useEffect(() => {
    if (!preloadSearch) return;
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (connection?.saveData) return;
    const w = window as unknown as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(warmSearch, { timeout: 4000 });
      return () => w.cancelIdleCallback?.(id);
    }
    const id = window.setTimeout(warmSearch, 2000);
    return () => window.clearTimeout(id);
  }, [preloadSearch]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target;
      if (target instanceof HTMLElement && (target.isContentEditable || target.closest('input, textarea, select, [role="dialog"]'))) return;
      if ((event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)) || (event.key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey)) {
        event.preventDefault(); setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return <><WoodenTopBar menu={
    <Button ref={triggerRef} variant="source" size="source" className="library-icon-control" aria-label="Toggle class menu" aria-controls="library-navigation" aria-expanded={menuExpanded} onClick={onToggleMenu} title="Class menu"><Menu /></Button>
    } brand={
    <Button asChild variant="source" size="source" className="library-brand"><Link to="/library"><span>FRESH TEACHER'S LIBRARY</span><BrandSlogan className="library-brand-caption" /></Link></Button>
    } actions={<>
      <Button ref={searchTrigger} variant="source" size="source" className="library-icon-control library-search-control" aria-label="Search the library" aria-keyshortcuts="Control+K Meta+K /" aria-haspopup="dialog" aria-expanded={searchOpen} title={`Search the library (${shortcut})`} onPointerEnter={warmSearchOnIntent} onFocus={warmSearchOnIntent} onClick={() => { warmSearch(); onCloseInstall(); setSearchOpen(true); }}><Search /><SearchShortcut /></Button>
      <ThemeToggle />
    </>} /><QuickSearch open={searchOpen} onOpenChange={setSearchOpen} triggerRef={searchTrigger} /></>;
});
