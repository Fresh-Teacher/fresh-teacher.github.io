import { EqualizerBars } from '@/components/music/EqualizerBars';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useSuspenseQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { Clock, LoaderCircle, Music2, Pause, Play, Search, X } from 'lucide-react';
import { artistOptions, searchOptions, musicHead } from '@/lib/music/catalog';
import { pageNumber, type ArtistSummary, type SongResult } from '@/lib/music/types';
import { Artwork, ArtistCard, CatalogError, MissingMusic, Section } from '@/components/music/CatalogUI';
import { useMusicPlayer } from '@/components/music/MusicPlayerProvider';
import { Button } from '@/components/ui/button';
import { StationCards } from '@/components/music/LiveStations';
import { searchStations } from '@/lib/music/live-stations';
import { radioCatalogOptions } from '@/lib/live/catalog-options';
import type { MusicTrack } from '@/lib/music/types';
import { openFullPlayer } from '@/components/music/MusicPlayerProvider';

type Filter = 'all' | 'songs' | 'stations' | 'artists';
const FILTERS: Array<{ id: Filter; label: string }> = [{ id: 'all', label: 'All' }, { id: 'songs', label: 'Songs' }, { id: 'stations', label: 'Live radios' }, { id: 'artists', label: 'Artists' }];
const RECENT_KEY = 'ugatunes-recent-searches';

export const Route = createFileRoute('/radio/search')({ staticData: { sitemap: false },
  validateSearch: (search: { q?: unknown; page?: unknown; type?: unknown }): { q: string; page: number; type?: 'songs' | 'stations' | 'artists' } => ({
    q: typeof search.q === 'string' ? search.q : '',
    page: pageNumber(search.page),
    ...(search.type === 'songs' || search.type === 'stations' || search.type === 'artists' ? { type: search.type } : {}),
  }),
  loaderDeps: ({ search }) => ({ q: search.q, page: search.page }),
  loader: async ({ context, deps }) => {
    const [data] = await Promise.all([
      context.queryClient.ensureQueryData(searchOptions(deps.q, deps.page)),
      ...(deps.q.trim().length >= 2 ? [context.queryClient.ensureQueryData(radioCatalogOptions())] : []),
    ]);
    return data;
  },
  head: () => musicHead('Search music', 'Find artists, songs and live radio stations in the Fresh Radio music collection.', undefined, '/search'),
  errorComponent: CatalogError,
  notFoundComponent: MissingMusic,
  component: SearchPage,
});

function readRecent(): string[] {
  try { const v: unknown = JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]'); return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(0, 8) : []; } catch { return []; }
}

function SearchPage() {
  const search = Route.useSearch();
  const { q, page } = search;
  const type: Filter = search.type ?? 'all';
  const navigate = useNavigate({ from: '/radio/search' });
  const [text, setText] = useState(q);
  const [recent, setRecent] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const { data, isFetching } = useSuspenseQuery({ ...searchOptions(q, page), refetchOnMount: false });

  useEffect(() => { setRecent(readRecent()); if (!q) inputRef.current?.focus(); }, []);
  useEffect(() => { setText(current => (current.trim() === q.trim() ? current : q)); }, [q]);
  // Live search: update results shortly after the listener stops typing.
  useEffect(() => {
    const next = text.trim();
    if (next === q.trim()) return;
    const t = setTimeout(() => { void navigate({ search: prev => ({ ...prev, q: next, page: 1 }), replace: true }); }, 250);
    return () => clearTimeout(t);
  }, [text, q, navigate]);

  const remember = (value: string) => {
    const v = value.trim(); if (v.length < 2) return;
    const next = [v, ...readRecent().filter(r => r.toLowerCase() !== v.toLowerCase())].slice(0, 8);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next)); setRecent(next);
  };
  const removeRecent = (value: string) => { const next = recent.filter(r => r !== value); localStorage.setItem(RECENT_KEY, JSON.stringify(next)); setRecent(next); };
  const runSearch = (value: string) => { setText(value); remember(value); void navigate({ search: prev => ({ ...prev, q: value, page: 1 }) }); };

  const active = q.trim().length >= 2;
  const artists = data?.artists ?? [];
  const songs = data?.songs ?? [];
  const { data: stationMatches } = useQuery({ ...radioCatalogOptions(), enabled: active });
  const stations = useMemo(() => active ? searchStations(q, 60, stationMatches) : [], [active, q, stationMatches]);
  const showArtists = (type === 'all' || type === 'artists') && artists.length > 0;
  const showSongs = (type === 'all' || type === 'songs') && songs.length > 0;
  const showStations = (type === 'all' || type === 'stations') && stations.length > 0;
  const needsMoreForSongs = active && (q.trim().split(/\s+/)[0] ?? '').length < 3;
  const lower = q.trim().toLowerCase();
  const exactArtist = artists.find(a => a.name.toLowerCase() === lower);
  const top: Top | undefined =
    type === 'all' && active
      ? (exactArtist ? { kind: 'artist', artist: exactArtist }
        : stations[0] && stations[0].title.toLowerCase().startsWith(lower) ? { kind: 'station', station: stations[0] }
        : songs[0] && songs[0].title.toLowerCase().startsWith(lower) ? { kind: 'song', song: songs[0] }
        : artists[0] ? { kind: 'artist', artist: artists[0] } : songs[0] ? { kind: 'song', song: songs[0] } : stations[0] ? { kind: 'station', station: stations[0] } : undefined)
      : undefined;

  return <>
    <h1 className="mb-5 text-3xl font-bold">Search</h1>
    <form role="search" className="search-form sticky top-2 z-10 flex w-full items-center gap-3 rounded-full border border-border bg-card px-4 shadow-sm" onSubmit={e => { e.preventDefault(); runSearch(text.trim()); inputRef.current?.blur(); }}>
      <Search className="size-5 shrink-0 text-muted-foreground" />
      <input ref={inputRef} type="search" enterKeyHint="search" autoComplete="off" aria-label="Search artists, songs or radio stations" placeholder="What do you want to listen to?" value={text} onChange={e => setText(e.target.value)} className="h-12 min-w-0 flex-1 bg-transparent text-base outline-hidden [&::-webkit-search-cancel-button]:hidden" />
      {isFetching && <LoaderCircle aria-label="Searching" className="size-4 shrink-0 text-muted-foreground motion-safe:animate-spin" />}
      {text && <Button type="button" variant="ghost" size="icon" className="shrink-0 rounded-full" aria-label="Clear search" onClick={() => { setText(''); void navigate({ search: { q: '', page: 1 }, replace: true }); inputRef.current?.focus(); }}><X /></Button>}
    </form>

    {!active ? <ZeroState recent={recent} onPick={runSearch} onRemove={removeRecent} onClear={() => { localStorage.removeItem(RECENT_KEY); setRecent([]); }} typedOne={text.trim().length === 1} />
    : <div className={isFetching ? 'opacity-70 transition-opacity' : 'transition-opacity'}>
      <div className="mt-5 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Filter results">
        {FILTERS.map(f => <button key={f.id} role="tab" aria-selected={type === f.id} onClick={() => { void navigate({ search: ({ type: _t, ...prev }) => (f.id === 'all' ? prev : { ...prev, type: f.id, page: 1 }), replace: true }); }} className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${type === f.id ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground hover:bg-accent'}`}>{f.label}</button>)}
      </div>

      {top && <Section title="Top result"><TopResult top={top} onOpen={() => remember(q)} /></Section>}
      {showSongs && <Section title="Songs"><ul className="divide-y divide-border">{(type === 'all' ? songs.slice(0, 8) : songs).map(song => <li key={`${song.artistId}-${song.id}`}><SongResultRow song={song} onPlay={() => remember(q)} /></li>)}</ul>
        {type === 'all' && songs.length > 8 && <Button variant="ghost" className="mt-2" onClick={() => { void navigate({ search: prev => ({ ...prev, type: 'songs' }) }); }}>See all songs</Button>}</Section>}
      {showStations && <Section title="Live radios"><div className={type === 'all' ? 'music-shelf' : 'home-discovery-grid live-station-grid'}><StationCards stations={type === 'all' ? stations.slice(0, 12) : stations} variant="row" /></div>
        {type === 'all' && stations.length > 12 && <Button variant="ghost" className="mt-2" onClick={() => { void navigate({ search: prev => ({ ...prev, type: 'stations', page: 1 }) }); }}>See all stations</Button>}</Section>}
      {showArtists && <Section title="Artists"><div className="music-shelf">{(type === 'all' ? artists.slice(0, 12) : artists).map(artist => <div key={artist.id} onClick={() => remember(q)}><ArtistCard artist={artist} /></div>)}</div>
        {type === 'all' && artists.length > 12 && <Button variant="ghost" className="mt-2" onClick={() => { void navigate({ search: prev => ({ ...prev, type: 'artists' }) }); }}>See all artists</Button>}</Section>}
      {needsMoreForSongs && (type === 'all' || type === 'songs') && <p className="mt-6 text-sm text-muted-foreground">Keep typing — songs appear from 3 letters.</p>}
      {!showArtists && !showSongs && !showStations && !isFetching && <div className="py-14 text-center"><Music2 className="mx-auto mb-4 size-10 text-muted-foreground" /><p className="text-lg font-semibold">No results for “{q}”</p><p className="mt-1 text-sm text-muted-foreground">Check the spelling or try a different artist, song or station name.</p></div>}
      {(page > 1 || data?.more) && (type === 'songs' || type === 'artists') && <div className="mt-6 flex items-center gap-4">
        <Button variant="outline" disabled={page <= 1} onClick={() => { void navigate({ search: prev => ({ ...prev, page: page - 1 }) }); }}>Previous</Button>
        <span className="text-sm text-muted-foreground">Page {page}</span>
        <Button variant="outline" disabled={!data?.more} onClick={() => { void navigate({ search: prev => ({ ...prev, page: page + 1 }) }); }}>Next</Button>
      </div>}
    </div>}
  </>;
}

const tile = 'relative flex aspect-[16/9] overflow-hidden rounded-lg p-4 text-lg font-bold text-white shadow-sm transition-transform hover:scale-[1.02]';
const tileBg = (hue: number) => ({ background: `linear-gradient(135deg, oklch(0.55 0.17 ${hue}), oklch(0.35 0.12 ${hue + 30}))` });
const tileIcon = <Music2 className="absolute -bottom-2 -right-2 size-16 rotate-[20deg] opacity-30" />;

function ZeroState({ recent, onPick, onRemove, onClear, typedOne }: { recent: string[]; onPick: (v: string) => void; onRemove: (v: string) => void; onClear: () => void; typedOne: boolean }) {
  return <>
    {typedOne && <p className="mt-4 text-sm text-muted-foreground">Type at least 2 letters to search.</p>}
    {recent.length > 0 && <Section title="Recent searches">
      <ul className="-mt-2">{recent.map(r => <li key={r} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
        <button className="flex min-w-0 items-center gap-3 rounded-md py-2.5 text-left hover:text-primary" onClick={() => onPick(r)}><Clock className="size-4 shrink-0 text-muted-foreground" /><span className="truncate">{r}</span></button>
        <Button variant="ghost" size="icon" aria-label={`Remove ${r} from recent searches`} onClick={() => onRemove(r)}><X /></Button>
      </li>)}</ul>
      <Button variant="link" className="px-0 text-muted-foreground" onClick={onClear}>Clear recent searches</Button>
    </Section>}
    <Section title="Browse all">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        <Link to="/radio/top-100" search={{ page: 1 }} className={tile} style={tileBg(350)}>Top 100{tileIcon}</Link>
        <Link to="/radio/top10" className={tile} style={tileBg(25)}>Top 10 Charts{tileIcon}</Link>
        <Link to="/radio/discover" className={tile} style={tileBg(200)}>Discover{tileIcon}</Link>
        <button type="button" onClick={() => onPick('Kadongo Kamu')} className={`${tile} text-left`} style={tileBg(140)}>Kadongo Kamu{tileIcon}</button>
        <button type="button" onClick={() => onPick('Eddy Kenzo')} className={`${tile} text-left`} style={tileBg(280)}>Eddy Kenzo{tileIcon}</button>
        <Link to="/radio/artists" search={{ letter: 'All', page: 1, q: '' }} className={tile} style={tileBg(45)}>All artists{tileIcon}</Link>
      </div>
    </Section>
  </>;
}

/** Song search results carry no audio, so the artist's catalog is loaded when the listener presses play. */
function useSongPlayback(song: SongResult) {
  const p = useMusicPlayer();
  const qc = useQueryClient();
  const [loading, setLoading] = useState(false);
  const active = p.currentTrack?.id === song.id && p.currentTrack.artistId === song.artistId;
  const play = async () => {
    if (active) { p.toggle(); return; }
    setLoading(true);
    try {
      const artist = await qc.fetchQuery(artistOptions(song.artistId));
      const track = artist.tracks.find(t => t.id === song.id);
      if (track) p.playTrack(track, artist.tracks);
    } finally { setLoading(false); }
  };
  return { active, playing: active && (p.isPlaying || p.isLoading), loading: loading || (active && p.isLoading), play };
}

function PlayIcon({ loading, playing }: { loading: boolean; playing: boolean }) {
  return loading ? <EqualizerBars /> : playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />;
}

function SongResultRow({ song, onPlay }: { song: SongResult; onPlay: () => void }) {
  const s = useSongPlayback(song);
  const label = `${s.playing ? 'Pause' : 'Play'} ${song.title}`;
  return <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-2">
    <div className="flex size-12 items-center justify-center rounded-md bg-muted"><Music2 className="size-5 text-muted-foreground" /></div>
    <div className="min-w-0">
      <Link to="/radio/song/$artistId/$songId" params={{ artistId: song.artistId, songId: song.id }} preload={false} onClick={onPlay} className={`block truncate text-[15px] font-semibold hover:underline ${s.active ? 'text-primary' : ''}`}>{song.title}</Link>
      <Link to="/radio/artist/$artistId" params={{ artistId: song.artistId }} preload={false} className="block w-fit max-w-full truncate text-sm text-muted-foreground hover:underline">{song.artist}</Link>
    </div>
    <Button size="icon" variant="ghost" className={`rounded-full ${s.active ? 'text-primary' : ''}`} aria-label={label} title={label} onClick={() => { onPlay(); void s.play(); }}><PlayIcon loading={s.loading} playing={s.playing} /></Button>
  </div>;
}

type Top = { kind: 'artist'; artist: ArtistSummary } | { kind: 'song'; song: SongResult } | { kind: 'station'; station: MusicTrack };

function TopResult({ top, onOpen }: { top: Top; onOpen: () => void }) {
  if (top.kind === 'station') return <TopStation station={top.station} onOpen={onOpen} />;
  if (top.kind === 'artist') {
    const a = top.artist;
    return <Link to="/radio/artist/$artistId" params={{ artistId: a.id }} preload={false} onClick={onOpen} className="search-top-result flex items-center gap-5 rounded-xl bg-card p-5 transition-colors hover:bg-accent">
      <Artwork src={a.imageUrl} name={a.name} artist className="size-24 shrink-0" />
      <div className="min-w-0"><p className="truncate text-2xl font-bold">{a.name}</p><p className="mt-1 text-sm text-muted-foreground"><span className="mr-2 rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-foreground">Artist</span>{a.trackCount.toLocaleString()} songs</p></div>
    </Link>;
  }
  return <TopSong song={top.song} onOpen={onOpen} />;
}

function TopSong({ song, onOpen }: { song: SongResult; onOpen: () => void }) {
  const s = useSongPlayback(song);
  return <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 rounded-xl bg-card p-5">
    <div className="min-w-0">
      <Link to="/radio/song/$artistId/$songId" params={{ artistId: song.artistId, songId: song.id }} preload={false} onClick={onOpen} className="block truncate text-2xl font-bold hover:underline">{song.title}</Link>
      <p className="mt-1 text-sm text-muted-foreground"><span className="mr-2 rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-foreground">Song</span><Link to="/radio/artist/$artistId" params={{ artistId: song.artistId }} preload={false} className="hover:underline">{song.artist}</Link></p>
    </div>
    <Button size="icon" className="size-14 rounded-full shadow-md" aria-label={`${s.playing ? 'Pause' : 'Play'} ${song.title}`} onClick={() => { onOpen(); void s.play(); }}><PlayIcon loading={s.loading} playing={s.playing} /></Button>
  </div>;
}

function TopStation({ station, onOpen }: { station: MusicTrack; onOpen: () => void }) {
  const p = useMusicPlayer();
  const active = p.currentTrack?.kind === 'radio' && p.currentTrack.id === station.id;
  const playing = active && (p.isPlaying || p.isLoading);
  const where = [station.station?.frequency, station.station?.location || station.station?.country].filter(Boolean).join(' · ');
  return <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 rounded-xl bg-card p-5">
    <Artwork src={station.cover} name={station.title} className="size-20 shrink-0" />
    <div className="min-w-0">
      <Link to="/radio/song/$artistId/$songId" params={{ artistId: station.artistId, songId: station.id }} preload={false} onClick={onOpen} className="block truncate text-2xl font-bold hover:underline">{station.title}</Link>
      <p className="mt-1 truncate text-sm text-muted-foreground"><span className="mr-2 rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-foreground">Live radio</span>{where}</p>
    </div>
    <Button size="icon" className="size-14 rounded-full shadow-md" aria-label={`${playing ? 'Pause' : 'Listen to'} ${station.title}`} onClick={() => { onOpen(); if (active) p.toggle(); else { p.playTrack(station); openFullPlayer(); } }}><PlayIcon loading={active && p.isLoading} playing={playing} /></Button>
  </div>;
}
