import { freshflixHead } from "@/lib/freshflix/page-meta";
import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { getDetail } from "@/lib/freshflix/movie-api";
import { DetailPage } from "@/components/freshflix/DetailPage";
import { useDetailRows } from "@/hooks/freshflix/use-detail-rows";
import { jsonLd, movieSeo } from "@/lib/freshflix/seo";

const q = (id: string) =>
  queryOptions({
    queryKey: ["movie", id],
    queryFn: () => getDetail({ data: { kind: "movie", id: Number(id) } }),
    staleTime: 600_000,
  });
export const Route = createFileRoute("/freshflix/movie/$id")({
  staticData: { sitemap: false },
  validateSearch: (s: Record<string, unknown>): { vj?: string } => typeof s["vj"] === "string" ? { vj: s["vj"] } : {},
  // Catalog details are pre-baked; only remote trailer titles need upstream metadata.
  loader: ({ context, params }) => context.queryClient.ensureQueryData(q(params.id)),
  head: ({ loaderData, params }) => {
    const seo = loaderData ? movieSeo(loaderData) : null;
    const t = seo?.title ?? "Movie — FRESHFLIX";
    const desc = seo?.description ?? "Details, cast and trailer on FRESHFLIX.";
    const url = `/freshflix/movie/${params.id}`;
    return { ...freshflixHead({ path: url, title: t, description: desc, type: 'video.movie', image: loaderData?.backdrop ?? null }),
      scripts: seo ? [{ type: 'application/ld+json', children: jsonLd(seo.schema) }] : [] };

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
  const { vj } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data } = useSuspenseQuery(q(id));
  const rows = useDetailRows();
  return <DetailPage d={data} rows={rows} {...(vj ? { selectedVj: vj } : {})}
    onVjChange={(next) => { void navigate({ search: (prev) => ({ ...prev, vj: next }), replace: true, resetScroll: false }); }} />;
}
