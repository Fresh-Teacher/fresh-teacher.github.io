import { createFileRoute, useHydrated } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { freshflixHead } from "@/lib/freshflix/page-meta";
import { getReelplexiMovies } from "@/lib/freshflix/reelplexi-api";
import { ReelplexiCard } from "@/components/freshflix/ReelplexiMovies";
import { FeedLoading } from "@/components/feed-loading";
import { Button } from "@/components/freshflix/ui/button";

export const Route = createFileRoute("/freshflix/reelplexi/")({
  staticData: { sitemap: false },
  validateSearch: (s: Record<string, unknown>): { q?: string; page?: number } => ({ ...(typeof s["q"] === "string" && s["q"] ? { q: s["q"].slice(0, 120) } : {}), ...(Number(s["page"]) > 1 ? { page: Math.min(500, Math.floor(Number(s["page"]))) } : {}) }),
  head: () => freshflixHead({ path: "/freshflix/reelplexi", title: "Reelplexi movies — FreshFlix", description: "Browse and search Reelplexi movies and VJ translations alongside the FreshFlix catalog.", noindex: true }),
  component: Page,
  errorComponent: () => <p className="p-24 text-foreground">Reelplexi movies could not be loaded.</p>,
  notFoundComponent: () => <p className="p-24 text-foreground">Movie collection not found.</p>,
});
function Page() {
  const { q = "", page = 1 } = Route.useSearch(), navigate = Route.useNavigate(), hydrated = useHydrated();
  const [text, setText] = useState(q);
  useEffect(() => setText(q), [q]);
  const { data, isFetching, refetch } = useQuery({ queryKey: ["reelplexi-movies", page, q], queryFn: () => getReelplexiMovies(page, q), enabled: hydrated, retry: false, staleTime: 300000 });
  return <div className="px-4 pb-24 pt-24 sm:px-10">
    <h1 className="font-display text-3xl text-foreground">Reelplexi movies</h1>
    <p className="mt-2 text-muted-foreground">More movies and VJ translations on FreshFlix.</p>
    <form className="my-6 flex gap-2" onSubmit={e => { e.preventDefault(); void navigate({ search: text.trim() ? { q: text.trim() } : {} }); }}>
      <input aria-label="Search Reelplexi movies" maxLength={120} value={text} onChange={e => setText(e.target.value)} className="min-w-0 flex-1 rounded border border-border bg-background px-3 py-2 text-foreground" placeholder="Search movies or VJs" />
      <Button type="submit">Search</Button>
    </form>
    {isFetching ? <FeedLoading label="Loading Reelplexi movies…" /> : data?.ok ? <>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">{data.data.items.map(movie => <ReelplexiCard key={movie.id} movie={movie} grid />)}</div>
      {!data.data.items.length && <p className="text-muted-foreground">No Reelplexi movies found.</p>}
      <nav aria-label="Reelplexi pages" className="mt-8 flex items-center gap-4"><Button disabled={page === 1} variant="secondary" onClick={() => void navigate({ search: { ...(q ? { q } : {}), page: page - 1 } })}>Previous</Button><span className="text-foreground">Page {page}</span><Button disabled={!data.data.nextPage} onClick={() => void navigate({ search: { ...(q ? { q } : {}), page: data.data.nextPage ?? page } })}>Next</Button></nav>
    </> : <div><p role="status" className="text-muted-foreground">{data && !data.ok ? data.error : "Reelplexi movies are unavailable."}</p><Button className="mt-4" onClick={() => void refetch()}>Retry Reelplexi</Button></div>}
  </div>;
}