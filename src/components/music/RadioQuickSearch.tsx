import { useCallback } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { Music2, Radio, Users } from 'lucide-react';
import { searchOptions } from '@/lib/music/catalog';
import { searchStations } from '@/lib/music/live-stations';
import { radioCatalogOptions } from '@/lib/live/catalog-options';
import { createSearchRanker } from '@/lib/search-ranking';
import { SearchDialog, type QuickSearchItem, type SearchDialogProps } from '@/components/navigation/search-dialog';

export const RADIO_SEARCH_HISTORY = 'ugatunes-recent-searches';
const popular = ['Eddy Kenzo', 'Sheebah', 'My Love', 'CBS', 'Gospel'];

export function RadioQuickSearch(props: Pick<SearchDialogProps, 'open' | 'onOpenChange' | 'triggerRef'>) {
  const navigate = useNavigate();
  const client = useQueryClient();
  const search = useCallback(async (query: string) => {
    const [music, source] = await Promise.all([
      client.ensureQueryData(searchOptions(query, 1)), client.ensureQueryData(radioCatalogOptions()),
    ]);
    const stations = searchStations(query, 60, source);
    const rank = createSearchRanker(query);
    const rows: Array<{ item: QuickSearchItem; score: number }> = [];
    for (const song of music.songs) rows.push({ score: rank(song.title, song.artist) ?? 100,
      item: { id: `song:${song.artistId}:${song.id}`, title: song.title, detail: `Song · ${song.artist}`, icon: <Music2 aria-hidden="true" />,
        select: () => { void navigate({ to: '/radio/song/$artistId/$songId', params: { artistId: song.artistId, songId: song.id } }); } } });
    for (const artist of music.artists) rows.push({ score: rank(artist.name) ?? 100,
      item: { id: `artist:${artist.id}`, title: artist.name, detail: `Artist · ${artist.trackCount.toLocaleString()} songs`, icon: <Users aria-hidden="true" />,
        select: () => { void navigate({ to: '/radio/artist/$artistId', params: { artistId: artist.id } }); } } });
    for (const station of stations) rows.push({ score: rank(station.title) ?? 100,
      item: { id: `station:${station.id}`, title: station.title, detail: ['Live radio', station.station?.country].filter(Boolean).join(' · '), icon: <Radio aria-hidden="true" />,
        select: () => { void navigate({ to: '/radio/song/$artistId/$songId', params: { artistId: station.artistId, songId: station.id } }); } } });
    rows.sort((a, b) => a.score - b.score || a.item.title.localeCompare(b.item.title));
    return { items: rows.slice(0, 5).map(row => row.item), total: rows.length, more: music.more || stations.length === 60 };
  }, [client, navigate]);
  return <SearchDialog {...props} title="Search Fresh Radio" placeholder="Song, artist or live radio…" inputLabel="Quick search Fresh Radio"
    resultLabel="Matches" historyKey={RADIO_SEARCH_HISTORY} popular={popular} search={search}
    emptyHint="Try another song, artist or station name." onViewAll={q => { void navigate({ to: '/radio/search', search: { q, page: 1 } }); }} />;
}
