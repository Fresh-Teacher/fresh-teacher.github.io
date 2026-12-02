import { createFileRoute } from "@tanstack/react-router";
import { freshflixHead } from "@/lib/freshflix/page-meta";
import { SeriesCatalog } from "@/components/freshflix/SeriesCatalog";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { getSeriesList } from "@/lib/freshflix/movie-api";

const seriesQuery = queryOptions({ queryKey: ["freshflix-series"], queryFn: () => getSeriesList(), staleTime: 600_000 });

export const Route = createFileRoute("/freshflix/series")({
  staticData: { sitemap: true },
  head: () => freshflixHead({
    path: "/freshflix/series",
    title: "Luganda Translated Series — FRESHFLIX",
    description: "Watch Luganda translated TV series by your favourite VJs, season by season, on FRESHFLIX.",
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(seriesQuery),
  component: SeriesListPage,
  errorComponent: () => <div className="p-24 text-center text-muted-foreground">Series are unavailable right now. Try again later.</div>,
  notFoundComponent: () => <div className="p-24 text-center text-muted-foreground">Series not found.</div>,
});

function SeriesListPage() {
  const { data: all } = useSuspenseQuery(seriesQuery);
  return <SeriesCatalog all={all} />;
}
