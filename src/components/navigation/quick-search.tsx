import { useCallback } from 'react';
import { useRouter } from '@tanstack/react-router';
import { FileText } from 'lucide-react';
import { searchLibrary, preloadLibrarySearch } from '@/lib/library-search';
import { resourceTitle } from '@/lib/resources';
import { documentMetadata, documentSlug } from '@/lib/document-metadata';
import { POPULAR_SEARCHES, RECENT_SEARCH_KEY } from '@/lib/search-history';
import { SearchDialog, type SearchDialogProps } from './search-dialog';

export function QuickSearch(props: Pick<SearchDialogProps, 'open' | 'onOpenChange' | 'triggerRef'>) {
  const router = useRouter();
  const search = useCallback(async (query: string) => {
    const results = await searchLibrary(query, 1, 5);
    return { total: results.total, items: results.items.map(item => {
      const meta = documentMetadata(item);
      return { id: item.pdfUrl, title: resourceTitle(item),
        detail: [meta.level, meta.subject, meta.kind, meta.year].filter(Boolean).join(' · ') || 'Document',
        icon: <FileText aria-hidden="true" />, select: () => {
          void router.navigate({ to: '/doc/$slug', params: { slug: documentSlug(item) }, search: { source: '/search', query, page: 1 } });
        } };
    }) };
  }, [router]);
  return <SearchDialog {...props} title="Search the library" placeholder="Subject, class or document…" inputLabel="Quick search"
    resultLabel="Documents" historyKey={RECENT_SEARCH_KEY} popular={POPULAR_SEARCHES} preload={preloadLibrarySearch} search={search}
    emptyHint="Try another subject or class." onViewAll={query => {
      void router.navigate({ to: '/search', search: { query, page: 1, sort: 'source', type: 'all', layout: 'grid' } });
    }} />;
}
