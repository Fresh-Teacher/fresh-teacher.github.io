import { useEffect, useState } from 'react';

export function SearchShortcut() {
  const [label, setLabel] = useState('Ctrl K');
  useEffect(() => { setLabel(/Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K'); }, []);
  return <kbd className="library-search-shortcut" aria-hidden="true">{label}</kbd>;
}

/** Only the mounted section registers its search action. Never intercept typing. */
export function useSearchShortcut(openSearch: () => void) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target;
      if (event.defaultPrevented || event.repeat || event.altKey || event.shiftKey) return;
      if (target instanceof HTMLElement && (target.isContentEditable || target.closest('input, textarea, select, [role="dialog"]'))) return;
      if ((event.key.toLowerCase() === 'k' && (event.ctrlKey || event.metaKey)) || (event.key === '/' && !event.ctrlKey && !event.metaKey)) {
        event.preventDefault();
        openSearch();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openSearch]);
}