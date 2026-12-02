import { freshflixHead } from "@/lib/freshflix/page-meta";
import { absoluteUrl } from "@/lib/site";
import { jsonLd } from "@/lib/freshflix/seo";
import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { getDetail } from "@/lib/freshflix/movie-api";
import { DetailPage } from "@/components/freshflix/DetailPage";
import { useDetailRows } from "@/hooks/freshflix/use-detail-rows";
import { SeriesPage } from "@/components/freshflix/SeriesPage";

const q = (id: string) =>
  queryOptions({
    queryKey: ["tv", id],
    queryFn: () => getDetail({ data: { kind: "tv", id: Number(id) } }),
  });

export const Route = createFileRoute("/freshflix/tv/$id")({
  staticData: { sitemap: false },
  loader: ({ context, params }) => context.queryClient.ensureQueryData(q(params.id)),
  head: ({ loaderData, params }) => {
    const t = loaderData ? `${loaderData.title} — FRESHFLIX` : "FRESHFLIX";
    const desc = loaderData?.overview.slice(0, 155) ?? "Details, cast and trailer on FRESHFLIX.";
    const url = `/freshflix/tv/${params.id}`;
    return { ...freshflixHead({ path: url, title: t, description: desc, type: 'video.tv_show', image: loaderData?.backdrop ?? null }),
      scripts: loaderData ? [{ type: 'application/ld+json', children: jsonLd({ '@context': 'https://schema.org', '@type': 'TVSeries', name: loaderData.title, url: absoluteUrl(url), description: loaderData.overview, genre: loaderData.genres, ...(loaderData.backdrop ? { image: loaderData.backdrop } : {}) }) }] : [] };

  },
  component: Page,
  errorComponent: () => (
    <div className="p-24 text-center text-muted-foreground">
      It's not yet available. Try again later.
    </div>
  ),
  notFoundComponent: () => (
    <div className="p-24 text-center text-muted-foreground">
      It's not yet available. Try again later.
    </div>
  ),
});

function Page() {
  const { id } = Route.useParams();
  const { data } = useSuspenseQuery(q(id));
  const rows = useDetailRows();
  if (data.series) return <SeriesPage series={data.series} />;
  return <DetailPage d={data} rows={rows} />;
}
