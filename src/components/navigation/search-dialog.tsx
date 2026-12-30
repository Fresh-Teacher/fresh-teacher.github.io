import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { ArrowRight, Clock, Search, TrendingUp, X } from 'lucide-react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Dialog, DialogPortal, DialogOverlay, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { readRecentSearches, rememberSearch } from '@/lib/search-history';

export interface QuickSearchItem { id: string; title: string; detail: string; icon: ReactNode; select: () => void }
export interface QuickSearchResults { items: QuickSearchItem[]; total: number; more?: boolean }
export interface SearchDialogProps {
  open: boolean; onOpenChange: (open: boolean) => void;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
  title: string; placeholder: string; inputLabel: string; resultLabel: string;
  historyKey: string; popular: string[]; search: (query: string) => Promise<QuickSearchResults>;
  onViewAll: (query: string) => void; initialQuery?: string; preload?: () => Promise<unknown>;
  emptyHint: string;
}

/** One interaction and presentation implementation for every quick-search catalog. */
export function SearchDialog({ open, onOpenChange, triggerRef, title, placeholder, inputLabel,
  resultLabel, historyKey, popular, search, onViewAll, initialQuery = '', preload, emptyHint }: SearchDialogProps) {
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [input, setInput] = useState('');
  const [recent, setRecent] = useState<string[]>([]);
  const [results, setResults] = useState<QuickSearchResults>({ items: [], total: 0 });
  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [active, setActive] = useState(-1);
  const query = input.trim();
  const suggestions = recent.length ? recent : popular.slice(0, 5);
  const choices = query ? results.items.length : suggestions.length;

  useEffect(() => {
    if (!open) return;
    void preload?.().catch(() => undefined);
    setInput(initialQuery); setRecent(readRecentSearches(historyKey)); setResults({ items: [], total: 0 }); setActive(-1); setStatus('idle');
  }, [open, historyKey, initialQuery, preload]);

  useEffect(() => {
    if (!open || !query) { setResults({ items: [], total: 0 }); setStatus('idle'); return; }
    let cancelled = false;
    setStatus('loading'); setResults({ items: [], total: 0 }); setActive(-1);
    const timer = setTimeout(() => {
      void search(query).then(value => {
        if (!cancelled) { setResults(value); setStatus('ready'); }
      }).catch(() => { if (!cancelled) setStatus('error'); });
    }, 200);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [open, query, search]);

  useEffect(() => {
    if (active >= 0) document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: 'nearest' });
  }, [active, listId]);

  const viewAll = () => {
    if (query) rememberSearch(query, historyKey);
    onOpenChange(false); onViewAll(query);
  };
  const openItem = (item: QuickSearchItem) => {
    rememberSearch(query, historyKey); onOpenChange(false); item.select();
  };

  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogPortal>
      <DialogOverlay className="qs-overlay" />
      <DialogPrimitive.Content className="qs-dialog" aria-describedby={undefined}
        onOpenAutoFocus={event => { event.preventDefault(); inputRef.current?.focus(); }}
        onCloseAutoFocus={event => { event.preventDefault(); triggerRef.current?.focus(); }}>
        <div className="qs-heading"><DialogTitle className="qs-title">{title}</DialogTitle>
          <Button variant="source" size="source" className="qs-icon" aria-label="Close search" title="Close search" onClick={() => onOpenChange(false)}><X /></Button>
        </div>
        <form className="qs-form" role="search" onSubmit={event => { event.preventDefault(); viewAll(); }}>
          <Search aria-hidden="true" />
          <input ref={inputRef} value={input} type="search" autoComplete="off" spellCheck={false} enterKeyHint="search"
            placeholder={placeholder} aria-label={inputLabel} role="combobox" aria-autocomplete="list"
            aria-expanded={choices > 0} aria-controls={listId} aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
            onChange={event => { setInput(event.target.value); setResults({ items: [], total: 0 }); setActive(-1); setStatus(event.target.value.trim() ? 'loading' : 'idle'); }}
            onKeyDown={event => {
              if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && choices > 0) {
                event.preventDefault(); setActive(previous => event.key === 'ArrowDown' ? (previous + 1) % choices : (previous <= 0 ? choices - 1 : previous - 1));
              }
              if (event.key === 'Enter' && active >= 0) {
                event.preventDefault(); const item = results.items[active]; const suggestion = suggestions[active];
                if (query && item) openItem(item);
                else if (!query && suggestion) { setInput(suggestion); setActive(-1); }
              }
              else if (event.key === 'Enter') { event.preventDefault(); viewAll(); }
            }} />
          {input && <Button type="button" variant="source" size="source" className="qs-icon" aria-label="Clear quick search" title="Clear search" onClick={() => { setInput(''); setResults({ items: [], total: 0 }); setStatus('idle'); setActive(-1); inputRef.current?.focus(); }}><X /></Button>}
        </form>
        <div className="qs-results">
          <div className="qs-label">{query ? resultLabel : recent.length ? 'Recent searches' : 'Popular searches'}
            {!query && recent.length > 0 && <Button variant="source" size="source" onClick={() => { try { localStorage.removeItem(historyKey); } catch { /* Storage unavailable. */ } setRecent([]); }}>Clear</Button>}
          </div>
          <div role="status" className="qs-status">
            {status === 'loading' && 'Searching…'}
            {status === 'error' && 'Search is unavailable. Please try again.'}
            {status === 'ready' && (results.total ? `${results.total.toLocaleString()}${results.more ? "+" : ""} ${resultLabel.toLowerCase()} found` : `No ${resultLabel.toLowerCase()} found for “${query}”. ${emptyHint}`)}
          </div>
          <div id={listId} role="listbox" aria-label={query ? `Suggested ${resultLabel.toLowerCase()}` : 'Suggested searches'} aria-busy={status === 'loading'}>
            {query ? results.items.map((item, index) => {
              return <Button variant="source" size="source" className="qs-option" key={item.id} role="option" id={`${listId}-${index}`} aria-selected={active === index}
                onClick={() => openItem(item)}>{item.icon}<span><strong>{item.title}</strong><small>{item.detail}</small></span><ArrowRight aria-hidden="true" /></Button>;
            }) : suggestions.map((value, index) => <Button variant="source" size="source" className="qs-option" key={value} role="option" id={`${listId}-${index}`} aria-selected={active === index}
              onClick={() => { setInput(value); setActive(-1); }}>{recent.length ? <Clock aria-hidden="true" /> : <TrendingUp aria-hidden="true" />}<span>{value}</span><ArrowRight aria-hidden="true" /></Button>)}
          </div>
        </div>
        <Button variant="source" size="source" className="qs-all" onClick={viewAll}>{query && results.total > 0 ? results.more ? "View all results" : `View all ${results.total.toLocaleString()} results` : 'Browse full search'}<ArrowRight aria-hidden="true" /></Button>
      </DialogPrimitive.Content>
    </DialogPortal>
  </Dialog>;
}