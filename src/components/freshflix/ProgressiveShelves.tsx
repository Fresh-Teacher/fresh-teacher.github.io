import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { homeMoreQuery } from "@/lib/freshflix/home-query";
import { homeRows, type MediaRow } from "@/lib/freshflix/media-browsing";
import type { MediaCardData } from "@/lib/freshflix/movie-catalog";
import { HOME_SHELF_BATCH } from "@/lib/freshflix/data-saving";
import { LandscapeRow } from "./LandscapeCard";
import { Button } from "./ui/button";
import { FeedLoading } from "@/components/feed-loading";
import { ExploreMoreGrid } from './HomeInfiniteGrid';

/** `interleave` shelves (live TV groups) appear after the first movie row and then every second one, then after the last row. */
export function ProgressiveShelves({ initialRows, heroes, interleave = [], explore = false }: { initialRows: MediaRow[]; heroes: MediaCardData[]; interleave?: ReactNode[]; explore?: boolean }) {
  const [visible, setVisible] = useState(1);
  const [requestedMore, setRequestedMore] = useState(false);
  const sentinel = useRef<HTMLDivElement>(null);
  const { data: more, isFetching, isError, refetch } = useQuery({ ...homeMoreQuery, enabled: requestedMore });
  const rows = homeRows([...initialRows, ...(more?.rows ?? [])], heroes).filter(row => row.title !== "Luganda Translated");
  const advance = () => {
    if (visible < rows.length) setVisible(count => count + HOME_SHELF_BATCH);
    else if (!requestedMore) setRequestedMore(true);
  };
  const hasMore = visible < rows.length || !requestedMore || isFetching;
  useEffect(() => {
    const node = sentinel.current;
    if (!node || !hasMore || isFetching || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        observer.disconnect();
        if (visible < rows.length) setVisible(count => count + HOME_SHELF_BATCH);
        else if (!requestedMore) setRequestedMore(true);
      }
    }, { rootMargin: "0px" });
    observer.observe(node);
    return () => observer.disconnect();
  }, [visible, rows.length, requestedMore, isFetching, hasMore]);
  return <>
    {rows.slice(0, visible).map((row, i) => <Fragment key={row.title}>
      <LandscapeRow title={row.title} items={row.items} />
      {i % 2 === 0 && interleave[i / 2]}
    </Fragment>)}
    {!hasMore && interleave.slice(Math.ceil(Math.min(visible, rows.length) / 2))}
    <div ref={sentinel} className="mt-8 flex min-h-16 items-center justify-center">
      {isError ? <Button variant="secondary" onClick={() => void refetch()}>Retry loading movies</Button>
        : isFetching ? <FeedLoading label="Loading more movies…" />
        : hasMore ? <Button variant="secondary" onClick={advance}>More movies</Button> : null}
    </div>
    {explore && !hasMore && !isError && <ExploreMoreGrid displayed={[...heroes, ...initialRows.flatMap(row => row.items), ...rows.flatMap(row => row.items)]} />}
  </>;
}