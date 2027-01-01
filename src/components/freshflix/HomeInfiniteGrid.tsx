import { useEffect, useMemo, useRef, useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import type { MediaCardData } from "@/lib/freshflix/tmdb.functions";
import { dedupeAppend, mediaKey } from "@/lib/freshflix/media-browsing";
import type { VjSummary } from "@/lib/freshflix/luganda-movies";
import { getAllCategories, getCategoryBySlug, slugifyCategory } from "@/lib/freshflix/categories";
import { exploreQuery, SCROLL_PREFETCH_MARGIN } from "@/lib/freshflix/feed";
import { LandscapeCard } from "./LandscapeCard";
import { FeedLoading } from "@/components/feed-loading";

export function GenreFilterBar() {
  const genres = getAllCategories().filter(category => category.group === 'translated-genre' && category.count !== 0);
  return <nav className="mt-8 px-4 sm:px-10" aria-label="Browse movie categories">
    <h2 className="mb-3 font-display text-xl text-foreground">Browse movies</h2>
    <div className="flex flex-wrap gap-2">
      <Link to="/freshflix/category/$slug" params={{ slug: 'luganda-translated' }} search={{ page: 1 }} preload={false} className="btn-ghost min-h-11 px-4 py-2 text-sm">All translated movies</Link>
      <Link to="/freshflix/category/$slug" params={{ slug: 'non-translated-movies' }} search={{ page: 1 }} preload={false} className="btn-ghost min-h-11 px-4 py-2 text-sm">Original language</Link>
      <Link to="/freshflix/series" preload={false} className="btn-ghost min-h-11 px-4 py-2 text-sm">Series</Link>
      {genres.map(category => <Link key={category.slug} to="/freshflix/category/$slug" params={{ slug: category.slug }} search={{ page: 1 }} preload={false} className="btn-ghost min-h-11 px-4 py-2 text-sm">{category.title.replace(/^Translated /, '').replace(/ Movies$/, '')}</Link>)}
    </div>
  </nav>;
}

export function VjFilterBar({ vjs }: { vjs: VjSummary[] }) {
  if (!vjs.length) return null;
  return (
    <section className="mt-8" aria-label="Browse by VJ">
      <h2 className="mb-3 px-4 font-display text-xl text-foreground sm:px-10">Browse by VJ</h2>
      <div className="no-scrollbar flex gap-2 overflow-x-auto px-4 pb-1 sm:px-10">
        <Link
          to="/freshflix/category/$slug"
          params={{ slug: "luganda-translated" }}
          className="shrink-0 rounded-full border border-primary bg-primary px-4 py-1.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
        >
          All Translated <span>({getCategoryBySlug("luganda-translated")?.count ?? 0})</span>
        </Link>
        {vjs.map((vj) => (
          <Link
            key={vj.name}
            to="/freshflix/category/$slug"
            params={{ slug: slugifyCategory(vj.name) }}
            className="shrink-0 rounded-full border border-border bg-card px-4 py-1.5 text-sm font-semibold text-foreground transition-colors hover:border-primary/60 hover:bg-secondary"
          >
            {vj.name} <span className="text-muted-foreground">({vj.count})</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

/** Observer stays connected; the latest enabled/onReach are read through refs. */
export function useScrollSentinel(enabled: boolean, onReach: () => void) {
  const ref = useRef<HTMLDivElement | null>(null);
  const state = useRef({ enabled, onReach });
  state.current = { enabled, onReach };
  const [node, setNode] = useState<HTMLDivElement | null>(null);
  const callbackRef = useMemo(
    () => (el: HTMLDivElement | null) => {
      ref.current = el;
      setNode(el);
    },
    [],
  );
  useEffect(() => {
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (state.current.enabled && entries.some((e) => e.isIntersecting)) state.current.onReach();
      },
      { rootMargin: `${SCROLL_PREFETCH_MARGIN}px` },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [node]);
  // Re-check when re-enabled while the sentinel is still on screen.
  useEffect(() => {
    if (!enabled || !node) return;
    const r = node.getBoundingClientRect();
    if (r.top < window.innerHeight + SCROLL_PREFETCH_MARGIN && r.bottom > -SCROLL_PREFETCH_MARGIN) state.current.onReach();
  }, [enabled, node]);
  return callbackRef;
}

/** Counts consecutive fetched pages that added no new visible items. */
export function useEmptyStreak(pageCount: number, itemCount: number) {
  const [streak, setStreak] = useState(0);
  const prev = useRef({ pageCount, itemCount });
  useEffect(() => {
    const p = prev.current;
    if (pageCount > p.pageCount) setStreak((n) => (itemCount > p.itemCount ? 0 : n + 1));
    prev.current = { pageCount, itemCount };
  }, [pageCount, itemCount]);
  return streak;
}

export function LoadMoreError({ onRetry }: { onRetry: () => void }) {
  return (
    <div role="alert" className="mt-6 flex flex-wrap items-center justify-center gap-3 rounded-xl border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
      Couldn't load more titles.
      <button type="button" onClick={onRetry} className="font-semibold text-primary hover:underline">
        Try again
      </button>
    </div>
  );
}

export function LoadMoreButton({ loading, onClick }: { loading: boolean; onClick: () => void }) {
  return (
    <div className="mt-8 flex justify-center">
      <button type="button" className="btn-ghost min-w-52 justify-center disabled:opacity-60" disabled={loading} onClick={onClick}>
        {loading ? "Loading titles…" : "Load More Titles"}
      </button>
    </div>
  );
}

/** Polite screen-reader announcement when more titles arrive. */
export function FeedStatus({ count }: { count: number }) {
  const [msg, setMsg] = useState("");
  const last = useRef(count);
  useEffect(() => {
    if (count > last.current) setMsg(`Loaded ${count - last.current} more titles, ${count} total`);
    last.current = count;
  }, [count]);
  return <p className="sr-only" aria-live="polite" role="status">{msg}</p>;
}

export function GridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="min-w-0">
          <div className="poster-frame img-shimmer aspect-[2/3]" />
          <div className="img-shimmer mt-2 h-4 w-3/4 rounded" />
        </div>
      ))}
    </>
  );
}

export function ExploreMoreGrid({
  displayed,
}: {
  displayed: Pick<MediaCardData, "id" | "kind">[];
}) {
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isPending, isFetchNextPageError, isError } = useInfiniteQuery(exploreQuery);
  const navigate = useNavigate({ from: "/freshflix/" });
  const { page: requestedPage } = useSearch({ from: "/freshflix/" });
  const page = requestedPage ?? 1;

  const items = useMemo(() => {
    const raw = data?.pages.flatMap((p) => p.items) ?? [];
    return dedupeAppend(displayed, raw);
  }, [data, displayed]);

  const failed = isFetchNextPageError || (isError && !data);
  const emptyStreak = useEmptyStreak(data?.pages.length ?? 0, items.length);
  // Discover continuously as the visitor scrolls; empty batches pause for a deliberate retry.
  const autoLoad = emptyStreak < 3;
  const exhausted = !hasNextPage;
  const loadedPage = data?.pages.length ?? 0;

  // Restore a shared/returned browsing depth without throwing away its earlier batches.
  useEffect(() => {
    if (loadedPage < page && !isPending && !failed && !isFetchingNextPage && hasNextPage) void fetchNextPage();
  }, [loadedPage, page, isPending, failed, isFetchingNextPage, hasNextPage, fetchNextPage]);

  useEffect(() => {
    if (loadedPage > page) {
      void navigate({ search: (previous) => ({ ...previous, page: loadedPage }), replace: true, resetScroll: false });
    }
  }, [loadedPage, navigate, page]);

  useEffect(() => {
    if (autoLoad && !isPending && !failed && !isFetchingNextPage && hasNextPage && items.length < 8 && emptyStreak < 3) {
      void fetchNextPage();
    }
  }, [autoLoad, fetchNextPage, hasNextPage, isFetchingNextPage, isPending, items.length, emptyStreak, failed]);

  const sentinelRef = useScrollSentinel(autoLoad && !exhausted && !isFetchingNextPage && !failed, () => {
    void fetchNextPage();
  });

  return (
    <section className="mt-10 px-4 sm:px-10" aria-label="More movies to explore">
      <h2 className="mb-2 font-display text-xl text-foreground">More to explore</h2>
      <p className="mb-4 text-sm text-muted-foreground">Keep discovering movies beyond the featured collections.</p>
      <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 lg:grid-cols-4">
        {items.map((m) => (
          <div key={mediaKey(m)} className="feed-cell min-w-0">
            <LandscapeCard m={m} grid />
          </div>
        ))}
        {(isPending || isFetchingNextPage) && <GridSkeleton count={8} />}
      </div>
      {(isPending || isFetchingNextPage) && <FeedLoading />}
      {failed && <LoadMoreError onRetry={() => void fetchNextPage()} />}
      {!failed && !exhausted && !autoLoad && (
        <LoadMoreButton loading={isFetchingNextPage} onClick={() => void fetchNextPage()} />
      )}
      <FeedStatus count={items.length} />
      {autoLoad && !exhausted && <div ref={sentinelRef} className="h-10" aria-hidden="true" />}
    </section>
  );
}
