import { Link, useHydrated } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { getReelplexiMovies } from "@/lib/freshflix/reelplexi-api";
import type { ReelplexiMovie } from "@/lib/freshflix/reelplexi";
import { ScrollableShelf } from "@/components/ScrollableShelf";
import { FeedLoading } from "@/components/feed-loading";
import { Button } from "./ui/button";
import { Film } from "lucide-react";
import { ShelfBrowseLink } from './ShelfBrowseLink';

export function ReelplexiCard({ movie, grid = false }: { movie: ReelplexiMovie; grid?: boolean }) {
  return <Link to="/freshflix/reelplexi/$id" params={{ id: movie.id }} preload={false} className={grid ? "block min-w-0" : "landscape-card block shrink-0"}>
    <div className="poster-frame aspect-[2/3]">
      {movie.poster ? <img src={movie.poster} alt={movie.title} loading="lazy" decoding="async" className="h-full w-full object-contain" /> : <div className="flex h-full items-center justify-center"><Film className="h-8 w-8 text-muted-foreground" /></div>}
    </div>
    <p className="mt-2 line-clamp-2 text-sm font-semibold text-foreground">{movie.title}</p>
    <p className="mt-1 text-xs text-muted-foreground">{[movie.year, movie.vj, "Reelplexi"].filter(Boolean).join(" · ")}</p>
  </Link>;
}

export function ReelplexiMovies({ q = "" }: { q?: string }) {
  const hydrated = useHydrated();
  const { data, isFetching, isError, refetch } = useQuery({ queryKey: ["reelplexi-movies", 1, q], queryFn: () => getReelplexiMovies(1, q), enabled: hydrated, retry: false, staleTime: 300000 });
  return <section className="mt-8" aria-label={q ? "Reelplexi search results" : "Reelplexi movies"}>
    <div className="mb-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 sm:px-10"><h2 className="min-w-0 font-display text-xl text-foreground"><Link to="/freshflix/reelplexi" search={q ? { q } : {}} preload={false}>Reelplexi movies</Link></h2><ShelfBrowseLink destination={{ reelplexi: q }} title="Reelplexi movies" /></div>
    {isFetching && !data ? <FeedLoading label="Loading Reelplexi movies…" /> : data?.ok ? data.data.items.length ? <ScrollableShelf title="Reelplexi movies" className="landscape-row no-scrollbar flex gap-4 overflow-x-auto px-4 pb-2 sm:gap-3 sm:px-10">{data.data.items.slice(0, 12).map(movie => <ReelplexiCard key={movie.id} movie={movie} />)}<ShelfBrowseLink destination={{ reelplexi: q }} title="Reelplexi movies" end /></ScrollableShelf> : <p className="px-4 text-sm text-muted-foreground sm:px-10">No Reelplexi movies found.</p> : <div className="px-4 sm:px-10"><p role="status" className="text-sm text-muted-foreground">{data && !data.ok ? data.error : isError ? "Reelplexi is temporarily unavailable." : "Reelplexi movies load when this page opens."}</p>{hydrated && <Button className="mt-3" variant="secondary" onClick={() => void refetch()}>Retry Reelplexi</Button>}</div>}
  </section>;
}