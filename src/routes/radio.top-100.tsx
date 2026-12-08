import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { ChevronRight, Play } from 'lucide-react';
import { homeOptions } from '@/lib/music/home';
import { musicHead, shareImage } from '@/lib/music/catalog';
import { pageNumber } from '@/lib/music/types';
import { TrackRow, CatalogError, MissingMusic, Pager, PAGE_SIZE } from '@/components/music/CatalogUI';
import { useMusicPlayer } from '@/components/music/MusicPlayerProvider';
import { Button } from '@/components/ui/button';

export const Route = createFileRoute('/radio/top-100')({ staticData: { sitemap: false },
  validateSearch: (search: { page?: unknown }) => ({ page: search.page === undefined ? undefined : pageNumber(search.page) }),
  loader: ({ context }) => context.queryClient.ensureQueryData(homeOptions()),
  head: ({ loaderData }) => musicHead('The Fresh Radio 100', "The editor's selection of 100 Ugandan songs to play and download.", shareImage(loaderData?.countdown[0]?.cover), '/top-100'),
  component: Top100Page,
  errorComponent: CatalogError,
  notFoundComponent: MissingMusic,
});

function Top100Page() {
  const { data } = useSuspenseQuery(homeOptions());
  const { page: rawPage } = Route.useSearch();
  const navigate = useNavigate({ from: '/radio/top-100' });
  const player = useMusicPlayer();
  const tracks = data.countdown;
  const pages = Math.max(1, Math.ceil(tracks.length / PAGE_SIZE));
  const page = Math.min(rawPage ?? 1, pages);
  const start = (page - 1) * PAGE_SIZE;
  return <>
    <nav className="breadcrumbs" aria-label="Breadcrumb"><Link to="/radio">Discover</Link><ChevronRight /><span aria-current="page">The Fresh Radio 100</span></nav>
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div><p className="profile-kicker">Editor's selection</p><h1 className="text-3xl font-bold">The Fresh Radio 100</h1></div>
      <Button className="rounded-full" onClick={() => { const first = tracks[0]; if (first) player.playTrack(first, tracks); }}><Play className="size-4" />Play all</Button>
    </div>
    <ol className="home-chart-list" aria-label="Fresh Radio 100">{tracks.slice(start, start + PAGE_SIZE).map((track, index) => <li key={`${track.artistId}-${track.id}`}><span className="home-chart-rank">{String(start + index + 1).padStart(2, '0')}</span><TrackRow track={track} index={start + index} queue={tracks} /></li>)}</ol>
    <Pager page={page} pages={pages} label="Top 100 pages" onPage={next => { void navigate({ search: { page: next } }); window.scrollTo({ top: 0 }); }} />
  </>;
}
