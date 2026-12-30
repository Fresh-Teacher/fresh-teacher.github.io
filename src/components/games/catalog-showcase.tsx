import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { catalogPageQueryOptions } from "@/lib/games/catalog";
import type { CatalogCategory, CatalogGameSummary } from "@/lib/games/catalog-shared";
import { GameCard } from "./game-card";
import { RecentGameCard } from "./recent-game-card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

export function GameCarousel({ title, items, category, multirow = false, historyLink = false, onRemove, headerAction }: { title: string; items: CatalogGameSummary[]; category?: CatalogCategory; multirow?: boolean; historyLink?: boolean; onRemove?: (slug: string) => void; headerAction?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [start, setStart] = useState(true);
  const [end, setEnd] = useState(false);
  const update = () => {
    const rail = ref.current;
    if (!rail) return;
    setStart(rail.scrollLeft <= 1);
    setEnd(rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 1);
  };
  useEffect(() => {
    const rail = ref.current;
    if (!rail) return;
    update();
    const observer = new ResizeObserver(update);
    observer.observe(rail);
    return () => observer.disconnect();
  }, [items.length]);
  const scroll = (direction: number) => {
    const rail = ref.current;
    if (rail) rail.scrollBy({ left: direction * rail.clientWidth * 0.85, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  };
  return <section className="fresh-carousel" aria-label={title}>
    <div className="fresh-section-heading"><h2>{title}{category && <small className="fresh-heading-count">{category.count.toLocaleString("en-US")} games</small>}</h2><div className="fresh-carousel-controls">
      {headerAction}
      {historyLink && <Link className="fresh-see-all" to="/games/history">See all <ChevronRight size={14} /></Link>}
      {category && <Link className="fresh-see-all" to="/games/category/$slug" params={{ slug: category.slug }} search={{ q: "" }}>See all {category.count.toLocaleString("en-US")} <ChevronRight size={14} /></Link>}
    </div></div>
    <div className="fresh-rail-navigation">
    <div ref={ref} className={`fresh-game-rail${multirow ? " fresh-game-rail-multi" : ""}`} onScroll={update} data-testid={`rail-${historyLink ? "continue-playing" : category?.slug ?? (multirow ? "favorites" : "featured")}`}>
      {items.map((game, index) => onRemove
        ? <RecentGameCard key={game.slug} game={game} index={index + 1} onRemove={onRemove} />
        : <GameCard key={game.slug} game={game} index={index + 1} />)}
    </div>
      <button type="button" className="fresh-edge-arrow fresh-edge-arrow-prev" aria-label={`Previous ${title}`} onClick={() => scroll(-1)} disabled={start}><ChevronLeft size={24} /></button>
      <button type="button" className="fresh-edge-arrow fresh-edge-arrow-next" aria-label={`Next ${title}`} onClick={() => scroll(1)} disabled={end}><ChevronRight size={24} /></button>
    </div>
  </section>;
}

export function CategoryCarousel({ category }: { category: CatalogCategory }) {
  const ref = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) { setVisible(true); observer.disconnect(); }
    }, { rootMargin: "200px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const { data, isError, refetch } = useQuery({ ...catalogPageQueryOptions(category.collection, 1), enabled: visible });
  return <section ref={ref} className="fresh-deferred-section" aria-label={`${category.name} collection`}>
    {data ? <GameCarousel title={`${category.name} games`} items={data.items.slice(0, 18)} category={category} /> : <>
      <div className="fresh-section-heading"><h2>{category.name} games<small className="fresh-heading-count">{category.count.toLocaleString("en-US")} games</small></h2><Link className="fresh-see-all" to="/games/category/$slug" params={{ slug: category.slug }} search={{ q: "" }}>See all {category.count.toLocaleString("en-US")} <ChevronRight size={14} /></Link></div>
      {isError ? <button className="portal-retry" onClick={() => void refetch()}>Retry {category.name} games</button> : <div className="fresh-skeleton-rail" aria-label={`Loading ${category.name} games`}>{Array.from({ length: 6 }, (_, index) => <div key={index} />)}</div>}
    </>}
  </section>;
}

export function CatalogGuide({ categories }: { categories: CatalogCategory[] }) {
  return <>
    <section className="fresh-tags" aria-label="Browse categories"><div className="fresh-section-heading"><h2>Find your favorites</h2></div><div className="fresh-tag-list">{categories.map(category => <Link to="/games/category/$slug" params={{ slug: category.slug }} search={{ q: "" }} key={category.slug}>{category.name}</Link>)}</div></section>
    <section className="fresh-guide"><h2>Play free games online at Fresh Games</h2><p>Discover a fresh adventure, solve a puzzle, or race to the finish. Choose a game and play right here in your browser—no visitor account required.</p>
      <Accordion type="single" collapsible>
        <AccordionItem value="genres"><AccordionTrigger>Explore by genre</AccordionTrigger><AccordionContent>Browse action, arcade, racing, puzzle, sports, and more. Each category is populated from our game catalog, so you can find the exact title shown on a card.</AccordionContent></AccordionItem>
        <AccordionItem value="play"><AccordionTrigger>How do I play?</AccordionTrigger><AccordionContent>Open a game card, then select Play game. The game loads inside Fresh Games. Use the game’s own controls and the Fullscreen button beneath the player. If a loading error appears, select Retry game.</AccordionContent></AccordionItem>
        <AccordionItem value="devices"><AccordionTrigger>Can I play on my phone?</AccordionTrigger><AccordionContent>Many games support touch controls, while others require a keyboard or mouse. Check the device information on each game page. Third-party availability can vary; retry or choose another game if a title cannot start.</AccordionContent></AccordionItem>
      </Accordion>
    </section>
  </>;
}
