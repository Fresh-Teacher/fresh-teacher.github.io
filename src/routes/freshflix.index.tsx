import { freshflixHead, freshflixHomeSchema, FRESHFLIX_TITLE, FRESHFLIX_DESCRIPTION } from "@/lib/freshflix/page-meta";
import { jsonLd } from "@/lib/freshflix/seo";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeft, ChevronRight, Play, Star } from "lucide-react";
import { Button } from "@/components/freshflix/ui/button";
import { homeQuery } from "@/lib/freshflix/home-query";
import { ProgressiveShelves } from "@/components/freshflix/ProgressiveShelves";
import { validateFeedSearch } from "@/lib/freshflix/feed";
import { featuredSlides, homeRows, releaseSearch } from "@/lib/freshflix/media-browsing";
import { LandscapeRow } from "@/components/freshflix/LandscapeCard";
import { VjFilterBar } from "@/components/freshflix/HomeInfiniteGrid";

export const Route = createFileRoute("/freshflix/")({
  staticData: { sitemap: true },
  validateSearch: validateFeedSearch,
  loader: ({ context }) => context.queryClient.ensureQueryData(homeQuery),
  head: ({ loaderData }) => ({
    ...freshflixHead({ path: '/freshflix', title: FRESHFLIX_TITLE, description: FRESHFLIX_DESCRIPTION,
      image: loaderData?.hero?.backdrop?.replace('/t/p/w780/', '/t/p/w1280/') ?? null }),
    scripts: [{ type: 'application/ld+json', children: jsonLd(freshflixHomeSchema()) }],
  }),
  component: Home,
  pendingMs: 300,
  pendingMinMs: 0,
  pendingComponent: () => (
    <div className="pb-20 pt-16" role="status" aria-busy="true" aria-label="Loading movies">
      <div className="img-shimmer min-h-[calc(60vh-4rem)] w-full" />
      {[0, 1, 2].map((row) => (
        <div key={row} className="mt-8 px-5 sm:px-10">
          <div className="img-shimmer h-5 w-40 rounded" />
          <div className="landscape-row mt-3 flex gap-4 overflow-hidden sm:gap-3">
            {[0, 1, 2, 3].map((card) => (
              <div key={card} className="landscape-card shrink-0">
                <div className="poster-frame img-shimmer aspect-[2/3]" />
                <div className="img-shimmer mt-2 h-4 w-3/4 rounded" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  ),
  errorComponent: ({ error }) => (
    <div className="p-24 text-center text-muted-foreground">
      {error instanceof Error ? error.message : "Something went wrong"}
    </div>
  ),
  notFoundComponent: () => <div className="p-24 text-center text-muted-foreground">Movies not found.</div>,
});

function Home() {
  const { data: first } = useSuspenseQuery(homeQuery);
  const data = first;
  const heroes = useMemo(() => {
    const trending = data.rows.find((r) => r.title === "Trending now")?.items ?? [];
    const live = trending.filter((m) => m.backdrop).slice(0, 7);
    return live.length ? live : featuredSlides(data.rows);
  }, [data.rows]);
  const rows = useMemo(() => homeRows(data.rows, heroes), [data.rows, heroes]);
  const lugandaRow = rows.find((r) => r.title === "Luganda Translated");
  return (
    <div className="pb-20 pt-16">
      <FeaturedCarousel heroes={heroes} />
      {lugandaRow && <LandscapeRow title={lugandaRow.title} items={lugandaRow.items} priority />}
      <VjFilterBar vjs={data.vjs} />
      <ProgressiveShelves initialRows={first.rows} heroes={heroes} />
    </div>
  );
}

function FeaturedCarousel({ heroes }: { heroes: import("@/lib/freshflix/tmdb.functions").MediaCardData[] }) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [interacting, setInteracting] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: heroes.length > 1 });

  useEffect(() => {
    if (!emblaApi) return;
    const onSelect = () => setSelectedIndex(emblaApi.selectedScrollSnap());
    onSelect();
    emblaApi.on("select", onSelect);
    emblaApi.on("reInit", onSelect);
    return () => {
      emblaApi.off("select", onSelect);
      emblaApi.off("reInit", onSelect);
    };
  }, [emblaApi]);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setReduceMotion(query.matches);
    updatePreference();
    query.addEventListener("change", updatePreference);
    return () => query.removeEventListener("change", updatePreference);
  }, []);

  useEffect(() => {
    if (!emblaApi || hovered || focused || interacting || reduceMotion || heroes.length < 2) return;
    const timer = window.setInterval(() => emblaApi.scrollNext(), 7000);
    return () => window.clearInterval(timer);
  }, [emblaApi, focused, heroes.length, hovered, interacting, reduceMotion]);

  return (
    <>
      {heroes.length > 0 && (
        <section
          aria-label="Featured movies and series"
          aria-roledescription="carousel"
          className="relative"
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => {
            setHovered(false);
            setInteracting(false);
          }}
          onFocusCapture={() => setFocused(true)}
          onBlurCapture={(event) => {
            if (!event.relatedTarget || !event.currentTarget.contains(event.relatedTarget as Node))
              setFocused(false);
          }}
          onPointerDownCapture={() => setInteracting(true)}
          onPointerUpCapture={() => setInteracting(false)}
          onPointerCancelCapture={() => setInteracting(false)}
        >
          <div className="overflow-hidden" ref={emblaRef}>
            <div className="flex">
              {heroes.map((hero, index) => {
                const Title = index === selectedIndex ? "h1" : "p";
                return (
                  <div
                    key={`${hero.kind}-${hero.id}`}
                    role="group"
                    aria-roledescription="slide"
                    aria-label={`${index + 1} of ${heroes.length}: ${hero.title}`}
                    aria-hidden={index !== selectedIndex}
                    className="relative min-h-[calc(85vh-4rem)] min-w-0 flex-[0_0_100%]"
                  >
                    <img
                      src={(hero.backdrop ?? "").replace("/t/p/w780/", "/t/p/w1280/")}
                      alt=""
                      loading={index === 0 ? "eager" : "lazy"}
                      decoding="async"
                      fetchPriority={index === 0 ? "high" : "auto"}
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                    <div className="hero-fade absolute inset-0" />
                    <div className="relative flex min-h-[calc(85vh-4rem)] max-w-2xl flex-col justify-end px-5 pb-24 sm:px-10">
                      <p className="text-xs font-semibold uppercase text-media-highlight">
                        Luganda Translated
                      </p>
                      <Title className="mt-3 break-words font-display text-5xl leading-[0.95] text-media-foreground sm:text-7xl">
                        {hero.title}
                      </Title>
                      <p className="mt-3 flex items-center gap-2 text-sm text-media-muted">
                        {hero.rating > 0 && <><Star className="h-4 w-4 fill-media-highlight text-media-highlight" />{hero.rating} · </>}
                        {hero.year}
                      </p>
                      <p className="mt-4 line-clamp-3 text-media-foreground">{hero.overview}</p>
                      <div className="mt-6">
                        {hero.kind === "tv" ? (
                          <Link
                            to="/freshflix/tv/$id"
                            preload={false}
                            params={{ id: String(hero.id) }}
                            tabIndex={index === selectedIndex ? 0 : -1}
                            className="btn-primary"
                            aria-label={`Watch ${hero.title}`}
                          >
                            <Play className="h-4 w-4 fill-current" />
                            Watch
                          </Link>
                        ) : (
                          <Link
                            to="/freshflix/movie/$id"
                            preload={false}
                            params={{ id: String(hero.id) }}
                            search={releaseSearch(hero)}
                            tabIndex={index === selectedIndex ? 0 : -1}
                            className="btn-primary"
                            aria-label={`Watch ${hero.title}`}
                          >
                            <Play className="h-4 w-4 fill-current" />
                            Watch
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          {heroes.length > 1 && (
            <>
              <div className="absolute bottom-16 right-4 flex gap-2 sm:right-10">
                <Button variant="ghost"
                  type="button"
                  aria-label="Previous featured title"
                  onClick={() => emblaApi?.scrollPrev()}
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-background/60 text-foreground backdrop-blur transition-colors hover:bg-secondary"
                >
                  <ChevronLeft className="h-5 w-5" />
                </Button>
                <Button variant="ghost"
                  type="button"
                  aria-label="Next featured title"
                  onClick={() => emblaApi?.scrollNext()}
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-background/60 text-foreground backdrop-blur transition-colors hover:bg-secondary"
                >
                  <ChevronRight className="h-5 w-5" />
                </Button>
              </div>
              <div
                className="absolute bottom-7 left-1/2 flex -translate-x-1/2 items-center gap-2"
                aria-label="Choose a featured title"
              >
                {heroes.map((hero, index) => (
                  <Button variant="ghost"
                    key={`${hero.kind}-${hero.id}`}
                    type="button"
                    aria-label={`Go to ${hero.title}`}
                    aria-current={index === selectedIndex ? "true" : undefined}
                    onClick={() => emblaApi?.scrollTo(index)}
                    className={`h-2 rounded-full transition-all ${index === selectedIndex ? "w-8 bg-primary" : "w-2 bg-foreground/40 hover:bg-foreground/70"}`}
                  />
                ))}
              </div>
            </>
          )}
        </section>
      )}
    </>
  );
}
