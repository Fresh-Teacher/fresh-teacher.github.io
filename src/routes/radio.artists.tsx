import { createFileRoute, redirect, useNavigate } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { browseOptions, directoryOptions, musicHead } from '@/lib/music/catalog';
import { pageNumber } from '@/lib/music/types';
import { ArtistCard, CatalogError, MissingMusic, SearchForm } from '@/components/music/CatalogUI';
import { Button } from '@/components/ui/button';

const letters = ['All', '#', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
export const Route = createFileRoute('/radio/artists')({ staticData: { sitemap: false },
  validateSearch: (search: { letter?: unknown; page?: unknown; q?: unknown }) => ({
    letter: typeof search.letter === 'string' && letters.includes(search.letter) ? search.letter : 'All',
    page: pageNumber(search.page),
    q: typeof search.q === 'string' ? search.q : '',
  }),
  loaderDeps: ({ search }) => ({ letter: search.letter, page: search.page, q: search.q }),
  beforeLoad: ({ search }) => {
    if (search.q.trim()) throw redirect({ to: '/radio/search', search: { q: search.q, page: 1 } });
  },
  loader: async ({ context, deps }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(browseOptions()),
      context.queryClient.ensureQueryData(directoryOptions(deps.letter, deps.page)),
    ]);
  },
  head: () => musicHead('Artists', 'Browse artists in the Fresh Radio collection, including regional music from DJ Erycom, from A to Z.', undefined, '/artists'),
  errorComponent: CatalogError,
  notFoundComponent: MissingMusic,
  component: ArtistsPage,
});

function ArtistsPage() {
  const { letter, page } = Route.useSearch();
  const navigate = useNavigate({ from: '/radio/artists' });
  const { data: browse } = useSuspenseQuery(browseOptions());
  const { data } = useSuspenseQuery(directoryOptions(letter, page));
  const pages = Math.max(1, Math.ceil(data.total / data.pageSize));
  const change = (nextLetter: string, nextPage: number) => {
    void navigate({ search: { letter: nextLetter, page: nextPage, q: '' } });
  };
  return <>
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <h1 className="text-3xl font-bold">Artist profiles</h1>
      <p className="text-sm text-muted-foreground">{browse.totalArtists.toLocaleString()} artists</p>
    </div>
    <SearchForm value="" onSearch={q => { void navigate({ to: '/radio/search', search: { q, page: 1 } }); }} />
    <nav aria-label="Artist alphabet" className="my-6 flex flex-wrap gap-2">
      {letters.map(item => <Button key={item} variant={letter === item ? 'default' : 'outline'}
        size="sm" aria-pressed={letter === item} aria-label={item === 'All' ? 'All artists' : `Artists starting with ${item}`}
        disabled={item !== 'All' && !browse.alphabet[item]} onClick={() => change(item, 1)}>{item}</Button>)}
    </nav>
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
      <span>{letter === 'All' ? 'All artists' : `${letter} · ${data.total.toLocaleString()} artists`}</span>
      <span>Page {page} of {pages}</span>
    </div>
    <div className="artist-grid" aria-label="Artists">{data.items.map(artist => <ArtistCard key={artist.id} artist={artist} />)}</div>
    <nav aria-label="Artist pages" className="mt-8 flex flex-wrap items-center justify-center gap-4">
      <Button variant="outline" disabled={page <= 1} onClick={() => change(letter, page - 1)}><ChevronLeft />Previous</Button>
      <span className="text-sm text-muted-foreground">{page} / {pages}</span>
      <Button variant="outline" disabled={page >= pages} onClick={() => change(letter, page + 1)}>Next<ChevronRight /></Button>
    </nav>
  </>;
}
