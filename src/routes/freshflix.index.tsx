import { PageAd } from '@/components/page-ad';
import { freshflixHead, freshflixHomeSchema, FRESHFLIX_TITLE, FRESHFLIX_DESCRIPTION } from "@/lib/freshflix/page-meta";
import { jsonLd } from "@/lib/freshflix/seo";
import { createFileRoute, linkOptions } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { homeQuery } from "@/lib/freshflix/home-query";
import { ProgressiveShelves } from "@/components/freshflix/ProgressiveShelves";
import { validateFeedSearch } from "@/lib/freshflix/feed";
import { featuredSlides, homeRows } from "@/lib/freshflix/media-browsing";
import { LandscapeRow } from "@/components/freshflix/LandscapeCard";
import { VjFilterBar } from "@/components/freshflix/HomeInfiniteGrid";
import { LiveTvGroupShelf, LiveTvShelf } from "@/components/freshflix/LiveTvCard";
import { LiveTvCarousel } from "@/components/freshflix/LiveTvCarousel";
import { heroLiveTvChannels, liveTvShelfGroups, liveTvCountryCounts } from "@/lib/freshflix/live-tv";
import { PlatformStats, tvStatIcons, type PlatformStat } from '@/components/PlatformStats';
import catalogSummary from '@/data/freshflix/catalog-summary.json';
import { EducationShelf } from '@/components/freshflix/EducationShelf';
import { educationShelfGroups, findEducationGroup, interleaveEducation } from '@/lib/freshflix/educational-videos';

const televisionStats: readonly PlatformStat[] = [
  { label: 'Live TV Channels', value: [...liveTvCountryCounts.values()].reduce((sum, count) => sum + count, 0), icon: tvStatIcons.channels, link: linkOptions({ to: '/freshflix/live', search: { country: 'all' } }) },
  { label: 'Countries Covered', value: liveTvCountryCounts.size, icon: tvStatIcons.countries, link: linkOptions({ to: '/freshflix/live', search: { country: 'all' } }) },
  { label: 'Luganda Movies', value: catalogSummary.translatedTotal, icon: tvStatIcons.movies, link: linkOptions({ to: '/freshflix/category/$slug', params: { slug: 'luganda-translated' }, search: { page: 1 } }) },
];

export const Route = createFileRoute("/freshflix/")({
  staticData: { sitemap: true },
  validateSearch: validateFeedSearch,
  loader: ({ context }) => context.queryClient.ensureQueryData(homeQuery),
  head: () => ({
    ...freshflixHead({ path: '/freshflix', title: FRESHFLIX_TITLE, description: FRESHFLIX_DESCRIPTION,
      image: heroLiveTvChannels[0]?.logo ?? null }),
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
  const education = findEducationGroup('all');
  // Alternate genre and continent shelves so both kinds show while scrolling.
  const tvShelves = useMemo(() => {
    const { genres, continents } = liveTvShelfGroups();
    const mixed = [];
    for (let i = 0; i < Math.max(genres.length, continents.length); i++) {
      const g = genres[i]; const c = continents[i];
      if (g) mixed.push(<LiveTvGroupShelf key={g.id} group={g} />);
      if (c) mixed.push(<LiveTvGroupShelf key={c.id} group={c} />);
    }
    return interleaveEducation(mixed, educationShelfGroups.map(group => <EducationShelf key={`education-${group.slug}`} group={group} />));
  }, []);
  return (
    <div className="pb-20 pt-16">
      <LiveTvCarousel />
      <PlatformStats name="Fresh TV" stats={televisionStats} />
      <LiveTvShelf />
      <div className="px-4 sm:px-10"><PageAd /></div>
      {education && <EducationShelf group={education} />}
      {lugandaRow && <LandscapeRow title={lugandaRow.title} items={lugandaRow.items} priority />}
      <VjFilterBar vjs={data.vjs} />
      <ProgressiveShelves initialRows={first.rows} heroes={heroes} interleave={tvShelves} />
    </div>
  );
}

