import { useCallback } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { Music2, Radio, Users } from 'lucide-react';
import { searchStations } from '@/lib/music/live-stations';
import { radioCatalogOptions } from '@/lib/live/catalog-options';
import { createSearchRanker } from '@/lib/search-ranking';
import { SearchDialog, type QuickSearchItem, type SearchDialogProps } from '@/components/navigation/search-dialog';

export const RADIO_SEARCH_HISTORY = 'fresh-radio-recent-searches';
const popular = ['CBS', 'Galaxy', 'BBC', 'Uganda'];

export function RadioQuickSearch(props: Pick<SearchDialogProps, 'open' | 'onOpenChange' | 'triggerRef'>) {
  const navigate = useNavigate();
  const client = useQueryClient();
  const search = useCallback(async (query: string) => {
    const source = await client.ensureQueryData(radioCatalogOptions());
    const stations = searchStations(query, 60, source);
    const rank = createSearchRanker(query);
    const rows = stations.map(station => ({ score: rank(station.title) ?? 100,
      item: { id: `station:${station.id}`, title: station.title, detail: ['Live radio', station.station?.country].filter(Boolean).join(' · '), icon: <Radio aria-hidden="true" />,
        select: () => { void navigate({ to: '/radio/station/$stationId', params: { stationId: station.id } }); } } }));
    rows.sort((a, b) => a.score - b.score || a.item.title.localeCompare(b.item.title));
    return { items: rows.slice(0, 5).map(row => row.item), total: rows.length, more: stations.length === 60 };
  }, [client, navigate]);
  return <SearchDialog {...props} title="Search Fresh Radio" placeholder="Station, country or language…" inputLabel="Quick search Fresh Radio"
    resultLabel="Matches" historyKey={RADIO_SEARCH_HISTORY} popular={popular} search={search}
    emptyHint="Try another station, country or language." onViewAll={q => { void navigate({ to: '/radio', search: { q } }); }} />;
}
