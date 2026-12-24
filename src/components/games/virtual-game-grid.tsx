import { useCallback, useEffect, useRef, useState } from "react";
import { useHydrated } from "@tanstack/react-router";
import { useWindowVirtualizer } from "@tanstack/react-virtual";

import type { CatalogGameSummary } from "@/lib/games/catalog-shared";
import { GameCard } from "./game-card";

type VirtualGameGridProps = {
  items: CatalogGameSummary[];
  hasMore: boolean;
  loadingMore: boolean;
  onLoadMore: () => void;
};

export function VirtualGameGrid(props: VirtualGameGridProps) {
  const hydrated = useHydrated();
  if (!hydrated) {
    return (
      <div className="portal-static-grid" aria-label="Games">
        {props.items.slice(0, 12).map((game, index) => (
          <GameCard key={game.slug} game={game} index={index} />
        ))}
      </div>
    );
  }
  return <WindowedGameGrid {...props} />;
}

function WindowedGameGrid({ items, hasMore, loadingMore, onLoadMore }: VirtualGameGridProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const [columns, setColumns] = useState(6);
  const [rowHeight, setRowHeight] = useState(280);
  const [scrollMargin, setScrollMargin] = useState(0);

  const measure = useCallback(() => {
    const element = listRef.current;
    if (!element) return;
    const width = element.clientWidth;
    const nextColumns = width < 520 ? 2 : width < 760 ? 3 : width < 1050 ? 4 : width < 1350 ? 5 : 6;
    const gap = 8;
    const cardWidth = Math.max(120, (width - gap * (nextColumns - 1)) / nextColumns);
    setColumns(nextColumns);
    setRowHeight(cardWidth * 0.75 + gap);
    setScrollMargin(element.getBoundingClientRect().top + window.scrollY);
  }, []);

  useEffect(() => {
    measure();
    const element = listRef.current;
    if (!element) return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [measure]);

  const rowCount = Math.ceil(items.length / columns);
  const virtualizer = useWindowVirtualizer({
    count: rowCount,
    estimateSize: () => rowHeight,
    overscan: 4,
    scrollMargin,
  });
  const virtualRows = virtualizer.getVirtualItems();

  useEffect(() => {
    virtualizer.measure();
  }, [columns, rowHeight, items.length, virtualizer]);

  useEffect(() => {
    const lastRow = virtualRows.at(-1);
    if (lastRow && lastRow.index >= rowCount - 3 && hasMore && !loadingMore) onLoadMore();
  }, [hasMore, loadingMore, onLoadMore, rowCount, virtualRows]);

  useEffect(() => {
    const element = sentinelRef.current;
    if (!element || !hasMore || loadingMore) return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) onLoadMore();
    }, { rootMargin: "600px 0px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, [hasMore, loadingMore, onLoadMore]);

  if (items.length === 0) return null;

  return (
    <><div
      ref={listRef}
      className="portal-virtual-list"
      style={{ height: virtualizer.getTotalSize() }}
      aria-label="Games"
      data-testid="catalog-grid"
      data-loaded-count={items.length}
    >
      {virtualRows.map((virtualRow) => {
        const start = virtualRow.index * columns;
        const rowItems = items.slice(start, start + columns);
        return (
          <div
            key={virtualRow.key}
            className="portal-virtual-row"
            style={{ transform: `translateY(${virtualRow.start - virtualizer.options.scrollMargin}px)` }}
          >
            <div
              className="portal-grid-row"
              style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
            >
              {rowItems.map((game, index) => (
                <GameCard key={game.slug} game={game} index={start + index} />
              ))}
            </div>
          </div>
        );
      })}
    </div><div ref={sentinelRef} className="portal-scroll-sentinel" aria-hidden="true" /></>
  );
}
