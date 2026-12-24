import { createFileRoute, Link, notFound, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { z } from "zod";

import { GamePortal } from "@/components/games/game-portal";
import { catalogManifestQueryOptions, catalogPageQueryOptions } from "@/lib/games/catalog";

const categorySearchSchema = z.object({ q: z.string().default("").catch("") });

export const Route = createFileRoute("/games/category/$slug")({
  staticData: { sitemap: false },
  validateSearch: categorySearchSchema,
  loader: async ({ context, params }) => {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(params.slug)) throw notFound();
    const manifest = await context.queryClient.ensureQueryData(catalogManifestQueryOptions());
    const category = manifest.categories.find((item) => item.slug === params.slug);
    if (!category) throw notFound();
    const page = await context.queryClient.ensureQueryData(catalogPageQueryOptions(category.collection, 1));
    if (!page) throw notFound();
    return { categoryName: category.name, total: page.total };
  },
  head: ({ loaderData }) => {
    const name = loaderData?.categoryName ?? "Category";
    const title = `${name} Games — Play Free Online | Fresh Games`;
    const description = `Play ${loaderData?.total.toLocaleString() ?? "free"} ${name.toLowerCase()} games in your browser, with no downloads or sign-up.`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: CategoryPage,
  errorComponent: CategoryError,
  notFoundComponent: CategoryNotFound,
});

function CategoryPage() {
  const { slug } = Route.useParams();
  const { q } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data: manifest } = useSuspenseQuery(catalogManifestQueryOptions());
  const category = manifest.categories.find((item) => item.slug === slug);
  if (!category) throw notFound();

  return (
    <GamePortal
      key={slug}
      collection={category.collection}
      title={`${category.name} games`}
      description={`Explore ${category.count.toLocaleString()} playable ${category.name.toLowerCase()} games. New cards load as you scroll, without rendering the whole catalog at once.`}
      searchQuery={q}
      onSearchChange={(query) => void navigate({ to: ".", replace: true, resetScroll: false, search: (previous) => ({ ...previous, q: query }) })}
    />
  );
}

function CategoryNotFound() {
  return (
    <main style={{ minHeight: "100vh", padding: "48px", textAlign: "center" }}>
      <h1>Category not found</h1>
      <p>This category is not in the current game catalog.</p>
      <Link to="/games">Browse all games</Link>
    </main>
  );
}

function CategoryError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <main style={{ minHeight: "100vh", padding: "48px", textAlign: "center" }}>
      <h1>This category didn’t load</h1>
      <p>The game catalog is temporarily unavailable.</p>
      <button type="button" onClick={() => { void router.invalidate(); reset(); }}>Try again</button>
      <Link to="/games">Back to all games</Link>
    </main>
  );
}
