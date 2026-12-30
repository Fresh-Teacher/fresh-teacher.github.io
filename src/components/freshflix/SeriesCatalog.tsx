import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/freshflix/ui/button";
import { LandscapeCard } from "./LandscapeCard";
import type { MediaCardData } from "@/lib/freshflix/tmdb.functions";
import { normalizeMovieTitle } from "@/lib/freshflix/luganda-shared";
import { MAASOKULUTIMBE_ONLY } from "@/lib/freshflix/catalog-visibility";

const PAGE_SIZE = 30;

export function SeriesCatalog({ all }: { all: MediaCardData[] }) {
  const [filter, setFilter] = useState("");
  const [page, setPage] = useState(0);
  const items = useMemo(() => filterSeries(all, filter), [all, filter]);
  const lastPage = Math.max(0, Math.ceil(items.length / PAGE_SIZE) - 1);
  const currentPage = Math.min(page, lastPage);
  const start = currentPage * PAGE_SIZE;
  const changePage = (next: number) => {
    setPage(next);
    window.scrollTo({ top: 0, behavior: "instant" });
  };
  return (
    <div className="px-4 pb-20 pt-28 sm:px-10">
      <h1 className="font-display text-4xl text-foreground">Luganda Series</h1>
      <p className="mt-2 text-sm text-muted-foreground">{all.length} translated series, every season and episode.</p>
      <input type="search" aria-label="Filter series" placeholder="Filter by title or VJ" value={filter}
        onChange={(e) => { setFilter(e.target.value); setPage(0); }}
        className="mt-5 min-h-11 w-full max-w-md rounded-md border border-border bg-background px-3 text-sm text-foreground" />
      {items.length === 0 ? <p className="mt-10 text-muted-foreground">{MAASOKULUTIMBE_ONLY && all.length === 0 ? "The older series collection is temporarily hidden while its provider is unavailable. Browse the latest movies on FreshFlix instead." : "No series match that name."}</p> : (
        <>
          <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 lg:grid-cols-5">
            {items.slice(start, start + PAGE_SIZE).map((m, i) => <LandscapeCard key={m.id} m={m} grid priority={i < 4} />)}
          </div>
          <nav aria-label="Series pages" className="mt-8 flex items-center justify-center gap-4">
            <Button variant="secondary" size="icon" className="min-h-11 min-w-11" aria-label="Previous series page" title="Previous page"
              disabled={currentPage === 0} onClick={() => changePage(currentPage - 1)}><ChevronLeft /></Button>
            <p role="status" className="text-center text-sm text-muted-foreground">{start + 1}–{Math.min(start + PAGE_SIZE, items.length)} of {items.length}</p>
            <Button variant="secondary" size="icon" className="min-h-11 min-w-11" aria-label="Next series page" title="Next page"
              disabled={currentPage === lastPage} onClick={() => changePage(currentPage + 1)}><ChevronRight /></Button>
          </nav>
        </>
      )}
    </div>
  );
}

/** Exact, prefix, contains, then every word in title or VJ. */
function filterSeries(all: MediaCardData[], filter: string): MediaCardData[] {
  const q = normalizeMovieTitle(filter);
  if (!q) return all;
  const words = q.split(" ");
  return all.map((item) => {
    const title = normalizeMovieTitle(item.title);
    const vj = normalizeMovieTitle(item.lugandaVj ?? "");
    const score = title === q ? 100 : title.startsWith(q) ? 80 : title.includes(q) ? 60
      : words.every((w) => title.includes(w) || vj.includes(w)) ? 40 : 0;
    return { item, score };
  }).filter(({ score }) => score > 0).sort((a, b) => b.score - a.score).map(({ item }) => item);
}