import { PageAd } from '@/components/page-ad';
import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Search, ChevronDown } from "lucide-react";
import { catalogManifestQueryOptions, catalogPageQueryOptions } from "@/lib/games/catalog";
import type { CatalogGameSummary } from "@/lib/games/catalog-shared";
import { VirtualGameGrid } from "./virtual-game-grid";
import { GameCard } from "./game-card";
import { CatalogGuide, CategoryCarousel, GameCarousel } from "./catalog-showcase";
import { ContinuePlaying } from "./continue-playing";

const featuredGames: CatalogGameSummary[] = [
  {
    "slug": "k-pop-christmas-idol",
    "title": "K Pop Christmas Idol",
    "category": "Girls",
    "thumbnail": "https://img.gamemonetize.com/s9jn70yosylulxoqbt9yeuhkxcdv8k2u/512x384.jpg"
  },
  {
    "slug": "glam-chic-corporate-aesthetic",
    "title": "Glam Chic Corporate Aesthetic",
    "category": "Girls",
    "thumbnail": "https://img.gamemonetize.com/m4h8h124mjds5givu3lt8n6w5ddorsev/512x384.jpg"
  },
  {
    "slug": "temple-run-2-macvg",
    "title": "Temple Run 2",
    "category": "Action",
    "thumbnail": "https://macvg-games.github.io/action-games/temple-run-2/img/og-icon.png"
  },
  {
    "slug": "subway-surfers",
    "title": "Subway Surfers",
    "category": "Action",
    "thumbnail": "https://macvg-games.github.io/action-games/subway-surfers/img/splash.jpg"
  },
  {
    "slug": "tetris",
    "title": "Tetris",
    "category": "Puzzle",
    "thumbnail": "https://img.gamemonetize.com/g8zgstvqwtavxjr39z275w6vbevvpwv6/512x384.jpg"
  },
  {
    "slug": "diana-s-city-fashion-beauty",
    "title": "Diana S City Fashion Beauty",
    "category": "Girls",
    "thumbnail": "https://img.gamemonetize.com/4642r8665kprf9ro93k21yukzeojxwed/512x384.jpg"
  },
  {
    "slug": "drive-mad-macvg",
    "title": "Drive Mad",
    "category": "Racing",
    "thumbnail": "https://macvg-games.github.io/driving-games/drive-mad/logo.jpg"
  },
  {
    "slug": "apple-shooter",
    "title": "Apple Shooter",
    "category": "Action",
    "thumbnail": "https://macvg-games.github.io/action-games/apple-shooter/Untitled.jpg"
  },
  {
    "slug": "ludo-classic",
    "title": "Ludo Classic",
    "category": "Action",
    "thumbnail": "https://img.gamemonetize.com/luqaexjt6itsaz00dfeooewpgm14xs9j/512x384.jpg"
  },
  {
    "slug": "dc-league-of-super-pets-jigsaw-puzzle",
    "title": "DC League of Super Pets Jigsaw Puzzle",
    "category": "Puzzle",
    "thumbnail": "https://img.gamemonetize.com/6ec7kbt3srh4w9hvb8ji4sflvf9zkf57/512x384.jpg"
  }
];

type GamePortalProps = { collection: string; title: string; description: string; searchQuery: string; onSearchChange: (query: string) => void };
type WorkerResponse = { id: number; items: CatalogGameSummary[]; total: number; error: string | null };

export function GamePortal({ collection, title, description, searchQuery, onSearchChange }: GamePortalProps) {
  const queryClient = useQueryClient();
  const { data: initialPage } = useSuspenseQuery(catalogPageQueryOptions(collection, 1));
  const { data: manifest } = useSuspenseQuery(catalogManifestQueryOptions());
  const [items, setItems] = useState(initialPage?.items ?? []);
  const [nextPage, setNextPage] = useState(2);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [searchItems, setSearchItems] = useState<CatalogGameSummary[]>([]);
  const [searchTotal, setSearchTotal] = useState(0);
  const [searchLimit, setSearchLimit] = useState(60);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [browseOpen, setBrowseOpen] = useState(false);
  const workerRef = useRef<Worker | null>(null);
  const requestRef = useRef(0);
  const loadingRef = useRef(false);

  // The search helper starts with the first search, not with the page.
  const searchWorker = useCallback(() => {
    if (workerRef.current) return workerRef.current;
    const worker = new Worker(new URL("../../lib/games/catalog-search.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      if (event.data.id !== requestRef.current) return;
      setSearchItems(event.data.items);
      setSearchTotal(event.data.total);
      setSearchError(event.data.error ?? "");
      setSearching(false);
    };
    worker.onerror = () => {
      setSearchError("Search is unavailable right now. Please try again.");
      setSearching(false);
    };
    workerRef.current = worker;
    return worker;
  }, []);
  useEffect(() => () => {
    workerRef.current?.terminate();
    workerRef.current = null;
  }, []);

  const normalizedQuery = searchQuery.trim();
  const searchCategory = collection.startsWith('category/') ? manifest.categories.find(item => item.collection === collection)?.name ?? '' : '';
  useEffect(() => { setSearchLimit(60); setSearchTotal(0); setSearchItems([]); }, [normalizedQuery, searchCategory]);
  useEffect(() => {
    if (!normalizedQuery) {
      requestRef.current += 1;
      setSearchItems([]);
      setSearchError("");
      setSearching(false);
      return;
    }
    setSearching(true);
    const id = ++requestRef.current;
    const timeout = window.setTimeout(() => {
      searchWorker().postMessage({ id, query: normalizedQuery, limit: searchLimit, category: searchCategory });
    }, 140);
    return () => window.clearTimeout(timeout);
  }, [normalizedQuery, searchWorker, searchLimit, searchCategory]);

  const loadMore = useCallback(() => {
    if (loadingRef.current || !initialPage || nextPage > initialPage.totalPages || normalizedQuery) return;
    loadingRef.current = true;
    setLoadingMore(true);
    setLoadError("");
    void queryClient
      .fetchQuery(catalogPageQueryOptions(collection, nextPage))
      .then((page) => {
        if (!page) throw new Error("Page unavailable");
        setItems((current) => {
          const existing = new Set(current.map((item) => item.slug));
          return [...current, ...page.items.filter((item) => !existing.has(item.slug))];
        });
        setNextPage(page.page + 1);
      })
      .catch(() => setLoadError("More games could not be loaded. Please try again."))
      .finally(() => {
        loadingRef.current = false;
        setLoadingMore(false);
      });
  }, [collection, initialPage, nextPage, normalizedQuery, queryClient]);

  const displayedItems = normalizedQuery ? searchItems : items;
  const hasMore = !normalizedQuery && Boolean(initialPage && nextPage <= initialPage.totalPages);
  if (!initialPage) throw new Error("This catalog collection is unavailable");
  const homepage = collection === "all" && !normalizedQuery;
  const categoryOrder = ["io", "action", "adventure", "arcade", "girls", "hypercasual", "clicker", "racing", "puzzle", "shooting", "sports", "2-player"];

  return <main className="portal-main" id="main-content" tabIndex={-1}>
    {homepage ? <>
      <h1 className="portal-visually-hidden">Free online games</h1>
      <section className="fresh-featured" aria-label="Featured now">
        <div className="fresh-section-heading"><h2>Featured now 🔥</h2><a className="fresh-see-all" href="#discover-games">Explore games <ChevronDown size={14} /></a></div>
        <div className="fresh-mosaic">{featuredGames.map((game, index) => <GameCard key={game.slug} game={game} index={index} backdrop />)}</div>
      </section>
      <ContinuePlaying />
      <PageAd />
      <GameCarousel title="Explore favorites 🏆" items={initialPage.items.slice(24, 48)} multirow />
      {categoryOrder.map(slug => { const category = manifest.categories.find(item => item.slug === slug); return category ? <CategoryCarousel key={slug} category={category} /> : null; })}
      <section className="fresh-discovery" id="discover-games"><div className="fresh-section-heading"><h2>Discover more games</h2></div><p>Find your next favorite in the full catalog.</p><button type="button" className="fresh-browse-button" aria-expanded={browseOpen} aria-controls="full-catalog-grid" onClick={() => setBrowseOpen(open => !open)}>{browseOpen ? "Hide full catalog" : `Explore all ${manifest.total.toLocaleString("en-US")} games`} <ChevronDown size={18} /></button></section>
    </> : <section className="portal-intro"><h1>{normalizedQuery ? `Search results for “${normalizedQuery}”` : title}</h1><p>{normalizedQuery ? (searchCategory ? `Matching games in ${searchCategory}.` : "Matching games from the complete catalog.") : description}</p><span>{normalizedQuery ? `${displayedItems.length.toLocaleString('en-US')} of ${searchTotal.toLocaleString('en-US')} matches` : `${initialPage.total.toLocaleString("en-US")} games`}</span></section>}
    {!homepage && displayedItems.length > 0 && <PageAd />}
    <div className="portal-results-status" role="status" aria-live="polite">{searching ? "Searching the full catalog…" : searchError || loadError}</div>
    {(!homepage || browseOpen) && <div id="full-catalog-grid"><VirtualGameGrid items={displayedItems} hasMore={hasMore} loadingMore={loadingMore} onLoadMore={loadMore} /></div>}
    {normalizedQuery && searchTotal > displayedItems.length && !searchError && <button type="button" className="fresh-browse-button" disabled={searching} onClick={() => setSearchLimit(limit => limit + 60)}>Show more results</button>}
    {!searching && normalizedQuery && displayedItems.length === 0 && !searchError && <div className="portal-empty"><Search size={42} /><h2>No games found</h2><p>Try a shorter title or browse a category from the menu.</p><button type="button" onClick={() => onSearchChange("")}>Show all games</button></div>}
    {loadError && <button type="button" className="portal-retry" onClick={loadMore}>Try loading more</button>}
    {loadingMore && <p className="portal-loading">Loading more games…</p>}
    <CatalogGuide categories={manifest.categories} />
  </main>;
}
