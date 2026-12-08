import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { ChevronRight, Pause, Play } from 'lucide-react';
import { mixOptions } from '@/lib/music/home';
import { musicHead, shareImage } from '@/lib/music/catalog';
import { pageNumber } from '@/lib/music/types';
import { Artwork, TrackRow, CatalogError, MissingMusic, Pager, PAGE_SIZE } from '@/components/music/CatalogUI';
import { useMusicPlayer } from '@/components/music/MusicPlayerProvider';
import { Button } from '@/components/ui/button';

export const Route = createFileRoute('/radio/mix/$mixId')({ staticData: { sitemap: false },
  validateSearch: (search: { page?: unknown }) => ({ page: search.page === undefined ? undefined : pageNumber(search.page) }),
  loader: ({ context, params }) => context.queryClient.ensureQueryData(mixOptions(params.mixId)),
  head: ({ loaderData, params }) => musicHead(
    loaderData?.title ?? 'Collection unavailable',
    loaderData ? `Listen to ${loaderData.title}: ${loaderData.tracks.length} songs selected from the Fresh Radio music catalog.` : 'This Fresh Radio collection is unavailable.',
    shareImage(loaderData?.tracks[0]?.cover),
    `/mix/${params.mixId}`,
  ),
  component: MixPage,
  errorComponent: CatalogError,
  notFoundComponent: MissingMusic,
});

function MixPage() {
  const { mixId } = Route.useParams();
  const { page: rawPage } = Route.useSearch();
  const navigate = useNavigate({ from: '/radio/mix/$mixId' });
  const { data: collection } = useSuspenseQuery(mixOptions(mixId));
  const player = useMusicPlayer();
  const pages = Math.max(1, Math.ceil(collection.tracks.length / PAGE_SIZE));
  const page = Math.min(rawPage ?? 1, pages);
  const start = (page - 1) * PAGE_SIZE;
  const active = collection.tracks.some(track => track.id === player.currentTrack?.id && track.artistId === player.currentTrack.artistId);
  const busy = active && (player.isPlaying || player.isLoading);
  return <>
    <nav className="breadcrumbs" aria-label="Breadcrumb"><Link to="/radio">Discover</Link><ChevronRight /><span aria-current="page">{collection.title}</span></nav>
    <header className="mix-profile">
      <div className="mix-cover">{collection.tracks.slice(0, 4).map(track => <Artwork key={`${track.artistId}-${track.id}`} src={track.cover} name={track.title} />)}</div>
      <div><p className="profile-kicker">Fresh Radio selection</p><h1>{collection.title}</h1><p className="text-muted-foreground">{collection.tracks.length} songs</p><Button onClick={() => { const first = collection.tracks[0]; if (active) player.toggle(); else if (first) player.playTrack(first, collection.tracks); }}>{busy ? <Pause /> : <Play />}{busy ? 'Pause' : 'Play'}</Button></div>
    </header>
    <div className="track-list">{collection.tracks.slice(start, start + PAGE_SIZE).map((track, index) => <TrackRow key={`${track.artistId}-${track.id}`} track={track} index={start + index} queue={collection.tracks} />)}</div>
    <Pager page={page} pages={pages} label="Collection pages" onPage={next => { void navigate({ search: { page: next } }); window.scrollTo({ top: 0 }); }} />
  </>;
}