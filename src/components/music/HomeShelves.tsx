import { EqualizerBars } from './EqualizerBars';
import { cloneElement, isValidElement, useEffect, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowRight, ChevronLeft, ChevronRight, LoaderCircle, Pause, Play, Shuffle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Artwork, SongArtwork, SongCard, TrackRow } from './CatalogUI';
import { DownloadButton } from './DownloadButton';
import { useMusicPlayer } from './MusicPlayerProvider';
import { discoveryOptions, uniqueTracks, type HomeCollection } from '@/lib/music/home';
import type { MusicTrack } from '@/lib/music/types';

export function HomeShelf({ title, eyebrow, children, artist = false, seeAll }: { title: string; eyebrow?: string; children: ReactNode; artist?: boolean; seeAll?: ReactNode }) {
  const rail = useRef<HTMLDivElement>(null);
  const scroll = (direction: number) => rail.current?.scrollBy({ left: direction * rail.current.clientWidth * .8, behavior: 'smooth' });
  return <section className="home-section"><div className="home-section-heading"><div>{eyebrow && <p className="home-eyebrow">{eyebrow}</p>}<h2>{isValidElement(seeAll) ? cloneElement(seeAll as ReactElement<{ className?: string; children?: ReactNode }>, { className: 'home-title-link', children: title }) : title}</h2></div><div className="home-shelf-controls">{seeAll}<Button variant="ghost" size="icon" aria-label={`Previous ${title}`} onClick={() => scroll(-1)}><ChevronLeft /></Button><Button variant="ghost" size="icon" aria-label={`More ${title}`} onClick={() => scroll(1)}><ChevronRight /></Button></div></div><div ref={rail} className={`music-shelf home-rail ${artist ? 'home-artist-rail' : ''}`}>{children}</div></section>;
}

export function QuickPick({ track, queue }: { track: MusicTrack; queue: MusicTrack[] }) {
  const player = useMusicPlayer();
  const active = player.currentTrack?.id === track.id && player.currentTrack.artistId === track.artistId;
  const busy = active && (player.isPlaying || player.isLoading);
  return <div className={`home-quick-pick ${active ? 'is-active' : ''}`}>
    <SongArtwork track={track} />
    <span className="min-w-0 home-quick-text">
      <Link to="/radio/song/$artistId/$songId" params={{ artistId: track.artistId, songId: track.id }} preload={false} className="home-quick-title">{track.title}</Link>
      <Link to="/radio/artist/$artistId" params={{ artistId: track.artistId }} preload={false} className="home-quick-artist">{track.artist}</Link>
    </span>
    <Button variant="ghost" size="icon" className="home-quick-play" aria-label={`${busy ? 'Pause' : 'Play'} ${track.title}`} onClick={() => active ? player.toggle() : player.playTrack(track, queue)}>{active && player.isLoading ? <EqualizerBars /> : active && player.isPlaying ? <Pause /> : <Play />}</Button>
    <DownloadButton track={track} iconOnly />
  </div>;
}

export function HomeMix({ collection }: { collection: HomeCollection }) {
  const player = useMusicPlayer();
  const active = collection.tracks.some(track => track.id === player.currentTrack?.id && track.artistId === player.currentTrack.artistId);
  const busy = active && (player.isPlaying || player.isLoading);
  const label = `${busy ? 'Pause' : 'Play'} ${collection.title}`;
  return <article className={`home-mix home-mix-${collection.id}`}>
    <Link to="/radio/mix/$mixId" params={{ mixId: collection.id }} search={{ page: undefined }} className="home-mix-link" aria-label={`Open ${collection.title} songs`}>
      <div className="home-mix-art" aria-hidden="true">{collection.tracks.slice(0, 4).map(track => <Artwork key={`${track.artistId}-${track.id}`} src={track.cover} name={track.title} />)}</div>
      <span><strong>{collection.title}</strong><small>{collection.trackCount ?? collection.tracks.length} songs</small></span>
    </Link>
    <Button variant="ghost" size="icon" className="home-mix-play" aria-label={label} title={label} onClick={() => { const first = collection.tracks[0]; if (active) player.toggle(); else if (first) player.playTrack(first, collection.tracks); }}>{busy ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}</Button>
  </article>;
}

export function HomeCountdown({ tracks }: { tracks: MusicTrack[] }) {
  const player = useMusicPlayer();
  return <section className="home-section home-countdown"><div className="home-section-heading"><div><p className="home-eyebrow">Editor's selection</p><h2><Link to="/radio/top-100" search={{ page: 1 }} className="home-title-link">The Fresh Radio 100</Link></h2></div><div className="flex items-center gap-2"><Link to="/radio/top-100" search={{ page: 1 }} className="see-all-link">View all<ArrowRight className="size-3" /></Link><Button variant="outline" className="rounded-full" onClick={() => { const first = tracks[0]; if (first) player.playTrack(first, tracks); }}><Play className="size-4" />Play all</Button></div></div><ol className="home-chart-list" aria-label="Fresh Radio editorial countdown">{tracks.slice(0, 10).map((track, index) => <li key={`${track.artistId}-${track.id}`}><span className="home-chart-rank">{String(index + 1).padStart(2, '0')}</span><TrackRow track={track} index={index} queue={tracks} /></li>)}</ol></section>;
}

export function HomeDiscovery({ initial }: { initial: MusicTrack[] }) {
  const client = useQueryClient();
  const [tracks, setTracks] = useState(initial);
  const [batch, setBatch] = useState(0);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  const [more, setMore] = useState(true);
  const [auto, setAuto] = useState(false);
  const sentinel = useRef<HTMLDivElement>(null);
  const load = async () => {
    if (pending) return;
    setPending(true); setError(false);
    try {
      const next = await client.fetchQuery(discoveryOptions(batch));
      setTracks(previous => uniqueTracks([...previous, ...next.tracks]));
      setBatch(previous => previous + 1); setMore(next.more);
    } catch { setError(true); } finally { setPending(false); }
  };
  useEffect(() => {
    const node = sentinel.current;
    if (!auto || !more || pending || error || !node) return;
    const observer = new IntersectionObserver(entries => { if (entries.some(entry => entry.isIntersecting)) void load(); }, { rootMargin: '600px 0px' });
    observer.observe(node);
    return () => observer.disconnect();
  });
  return <section id="explore" className="home-section home-discovery"><div className="home-section-heading"><div><p className="home-eyebrow">Beyond the familiar</p><h2>Keep discovering</h2></div><Shuffle className="size-5 text-muted-foreground" /></div><div className="home-discovery-grid">{tracks.map(track => <SongCard key={`${track.artistId}-${track.id}`} track={track} queue={tracks} />)}</div><div ref={sentinel} className="home-load-more" aria-live="polite">{error && <p role="alert">Songs couldn’t be loaded. Please try again.</p>}{more ? <Button variant="outline" disabled={pending} onClick={() => { setAuto(true); void load(); }}>{pending ? <LoaderCircle className="motion-safe:animate-spin" /> : <ArrowDown />}{pending ? 'Loading songs…' : error ? 'Try again' : 'Discover more songs'}</Button> : <Button asChild variant="outline"><Link to="/radio/artists" search={{ letter: 'All', q: '', page: 1 }}>Browse all artists<ArrowRight /></Link></Button>}</div></section>;
}