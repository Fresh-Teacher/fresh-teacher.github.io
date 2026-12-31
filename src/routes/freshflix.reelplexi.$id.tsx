import { createFileRoute, Link, useHydrated } from "@tanstack/react-router";
import { queryOptions, useQuery, useMutation } from "@tanstack/react-query";
import { freshflixHead } from "@/lib/freshflix/page-meta";
import { getReelplexiDownload, getReelplexiMovie, getReelplexiPlayer } from "@/lib/freshflix/reelplexi-api";
import { FeedLoading } from "@/components/feed-loading";
import { Button } from "@/components/freshflix/ui/button";

const detailQuery = (id: string) => queryOptions({ queryKey: ["reelplexi-detail", id], queryFn: () => getReelplexiMovie(id), retry: false, staleTime: 300000 });
export const Route = createFileRoute("/freshflix/reelplexi/$id")({
  staticData: { sitemap: false },
  loader: ({ context, params }) => context.queryClient.ensureQueryData(detailQuery(params.id)),
  head: ({ params, loaderData }) => {
    const movie = loaderData?.ok ? loaderData.data : null;
    return freshflixHead({ path: `/freshflix/reelplexi/${params.id}`, title: movie ? `${movie.title} — FreshFlix` : "Reelplexi movie — FreshFlix", description: movie?.overview || "Watch a Reelplexi movie and explore its VJ translation on FreshFlix.", image: movie?.poster ?? null, type: "video.movie", noindex: true });
  },
  component: Page,
  errorComponent: () => <p className="p-24 text-foreground">This Reelplexi movie could not be loaded.</p>,
  notFoundComponent: () => <p className="p-24 text-foreground">Reelplexi movie not found.</p>,
});
function Page() {
  const { id } = Route.useParams(), hydrated = useHydrated();
  const { data, isFetching, refetch } = useQuery({ ...detailQuery(id), enabled: hydrated });
  // A fresh grant is requested only on Play/Reload. It is never stored in persistent browser storage.
  const player = useMutation({ mutationKey: ["reelplexi-play", id], mutationFn: () => getReelplexiPlayer(id), retry: false });
  // The file link is requested on press and handed to the browser as a plain https address.
  const download = useMutation({ mutationKey: ["reelplexi-download", id], mutationFn: () => getReelplexiDownload(id), retry: false,
    onSuccess: result => { if (result.ok) window.location.assign(result.data.url); } });
  const movie = data?.ok ? data.data : null;
  const others = movie?.versions.filter(v => v.id !== id) ?? [];
  return <div className="mx-auto max-w-6xl px-4 pb-24 pt-24 sm:px-10">
    <Link to="/freshflix/reelplexi" search={{}} className="text-primary">← Reelplexi movies</Link>
    {isFetching ? <FeedLoading label="Loading movie details…" /> : movie ? <>
      <div className="relative mt-6 aspect-video overflow-hidden rounded-lg bg-muted">
        {player.data?.ok ? <iframe key={player.submittedAt} src={player.data.data.url} title={`${movie.title} — Reelplexi player`} allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" className="absolute inset-0 h-full w-full border-0" /> : movie.poster ? <img src={movie.poster} alt={movie.title} width={1280} height={720} fetchPriority="high" className="h-full w-full object-contain" /> : null}
      </div>
      <div className="mt-4 flex flex-wrap gap-3">
        <Button disabled={player.isPending} onClick={() => player.mutate()}>{player.isPending ? "Opening Reelplexi player…" : player.data?.ok ? "Reload Reelplexi player" : "Play movie"}</Button>
        <Button variant="secondary" disabled={download.isPending} onClick={() => download.mutate()}>{download.isPending ? "Preparing download…" : "Download movie"}</Button>
      </div>
      {(download.isError || (download.data && !download.data.ok)) && <p role="alert" className="mt-3 text-foreground">{download.data && !download.data.ok ? download.data.error : "The download could not be prepared. Please try again."}</p>}
      {others.length > 0 && <nav aria-label="Watch by VJ" className="mt-5 flex flex-wrap items-center gap-2">
        <span className="text-sm text-muted-foreground">Watch by VJ:</span>
        {movie.vj && <span aria-current="true" className="rounded-full bg-primary px-3 py-1 text-sm text-primary-foreground">{movie.vj}</span>}
        {others.map(v => <Link key={v.id} to="/freshflix/reelplexi/$id" params={{ id: v.id }} preload={false} className="rounded-full border border-border px-3 py-1 text-sm text-foreground">{v.vj}</Link>)}
      </nav>}
      {(player.isError || (player.data && !player.data.ok)) && <p role="alert" className="mt-3 text-foreground">{player.data && !player.data.ok ? player.data.error : "The player could not be opened. Please try again."}</p>}
      <p className="mt-6 text-sm text-primary">Reelplexi{movie.vj ? ` · ${movie.vj}` : ""}</p><h1 className="mt-2 font-display text-3xl text-foreground">{movie.title}</h1>
      <p className="mt-3 text-muted-foreground">{[movie.year, ...movie.genres].filter(Boolean).join(" · ")}</p><p className="mt-5 leading-relaxed text-foreground">{movie.overview}</p>
    </> : <div className="mt-6"><p role="status" className="text-muted-foreground">{data && !data.ok ? data.error : "This Reelplexi movie is unavailable."}</p><Button className="mt-4" onClick={() => void refetch()}>Retry movie details</Button></div>}
  </div>;
}