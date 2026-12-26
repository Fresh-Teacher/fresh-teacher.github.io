import { useCallback, useEffect, useRef } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { Gamepad2 } from 'lucide-react';
import type { CatalogGameSummary } from '@/lib/games/catalog-shared';
import { SearchDialog, type SearchDialogProps } from '@/components/navigation/search-dialog';

const popular = ['Puzzle', 'Racing', 'Football', 'Jigsaw', 'Adventure'];
const historyKey = 'fresh-games-recent-searches';
type Result = { items: CatalogGameSummary[]; total: number };
type Reply = Result & { id: number; error: string | null };

export function GamesQuickSearch({ categorySlug = '', categoryName = '', ...props }:
  Pick<SearchDialogProps, 'open' | 'onOpenChange' | 'triggerRef'> & { categorySlug?: string; categoryName?: string }) {
  const navigate = useNavigate();
  const worker = useRef<Worker | null>(null);
  const sequence = useRef(0);
  const pending = useRef(new Map<number, { resolve: (result: Result) => void; reject: (error: Error) => void }>());
  const stopWorker = useCallback(() => {
    worker.current?.terminate(); worker.current = null;
    for (const request of pending.current.values()) request.reject(new Error('Search closed'));
    pending.current.clear();
  }, []);
  useEffect(() => () => stopWorker(), [stopWorker]);
  useEffect(() => { if (!props.open) stopWorker(); }, [props.open, stopWorker]);
  const search = useCallback(async (query: string) => {
    if (!worker.current) {
      const instance = new Worker(new URL('../../lib/games/catalog-search.worker.ts', import.meta.url), { type: 'module' });
      instance.onmessage = (event: MessageEvent<Reply>) => {
        const request = pending.current.get(event.data.id);
        if (!request) return;
        pending.current.delete(event.data.id);
        if (event.data.error) request.reject(new Error(event.data.error));
        else request.resolve(event.data);
      };
      instance.onerror = () => stopWorker();
      worker.current = instance;
    }
    const id = ++sequence.current;
    const result = await new Promise<Result>((resolve, reject) => {
      pending.current.set(id, { resolve, reject });
      worker.current?.postMessage({ id, query, limit: 5, category: categoryName });
    });
    return { total: result.total, items: result.items.map(game => ({ id: game.slug, title: game.title,
      detail: game.category, icon: <Gamepad2 aria-hidden="true" />,
      select: () => { void navigate({ to: '/games/game/$slug', params: { slug: game.slug } }); },
    })) };
  }, [navigate, categoryName, stopWorker]);
  return <SearchDialog {...props} title={categoryName ? `Search ${categoryName} games` : 'Search Fresh Games'}
    placeholder="Game title or category…" inputLabel="Quick search Fresh Games" resultLabel="Games" historyKey={historyKey}
    popular={categoryName ? [categoryName] : popular} search={search} emptyHint="Try another game title or category."
    onViewAll={q => {
      if (categorySlug) void navigate({ to: '/games/category/$slug', params: { slug: categorySlug }, search: { q } });
      else void navigate({ to: '/games', search: { q } });
    }} />;
}
