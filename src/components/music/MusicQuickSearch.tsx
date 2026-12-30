import { useCallback } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { Music2, Radio, Users } from 'lucide-react';
import { searchOptions } from '@/lib/music/catalog';
import { createSearchRanker } from '@/lib/search-ranking';
import { SearchDialog, type QuickSearchItem, type SearchDialogProps } from '@/components/navigation/search-dialog';

export const MUSIC_SEARCH_HISTORY = 'fresh-music-recent-searches';
const popular = ['Eddy Kenzo', 'Sheebah', 'My Love', 'Gospel'];

export function MusicQuickSearch(props: Pick<SearchDialogProps, 'open' | 'onOpenChange' | 'triggerRef'>) {
  const navigate = useNavigate();
  const client = useQueryClient();
  const search = useCallback(async (query: string) => {
    const music = await client.ensureQueryData(searchOptions(query, 1));
    const rank = createSearchRanker(query);
    const rows: Array<{ item: QuickSearchItem; score: number }> = [];
    for (const song of music.songs) rows.push({ score: rank(song.title, song.artist) ?? 100,
      item: { id: `song:${song.artistId}:${song.id}`, title: song.title, detail: `Song · ${song.artist}`, icon: <Music2 aria-hidden="true" />,
        select: () => { void navigate({ to: '/music/song/$artistId/$songId', params: { artistId: song.artistId, songId: song.id } }); } } });
    for (const artist of music.artists) rows.push({ score: rank(artist.name) ?? 100,
      item: { id: `artist:${artist.id}`, title: artist.name, detail: `Artist · ${artist.trackCount.toLocaleString()} songs`, icon: <Users aria-hidden="true" />,
        select: () => { void navigate({ to: '/music/artist/$artistId', params: { artistId: artist.id } }); } } });
    rows.sort((a, b) => a.score - b.score || a.item.title.localeCompare(b.item.title));
    return { items: rows.slice(0, 5).map(row => row.item), total: rows.length, more: music.more };
  }, [client, navigate]);
  return <SearchDialog {...props} title="Search Fresh Music" placeholder="Song or artist…" inputLabel="Quick search Fresh Music"
    resultLabel="Matches" historyKey={MUSIC_SEARCH_HISTORY} popular={popular} search={search}
    emptyHint="Try another song or artist name." onViewAll={q => { void navigate({ to: '/music/search', search: { q, page: 1 } }); }} />;
}
