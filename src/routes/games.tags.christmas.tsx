import { createFileRoute, Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { z } from "zod";
import { gamesCollectionHead } from "@/lib/games/seo";
import { GamePortal } from "@/components/games/game-portal";
import { catalogManifestQueryOptions, catalogPageQueryOptions } from "@/lib/games/catalog";

export const Route = createFileRoute("/games/tags/christmas")({
  staticData: { sitemap: true },
  validateSearch: z.object({ q: z.string().optional() }),
  loader: async ({ context }) => {
    const [, page] = await Promise.all([
      context.queryClient.ensureQueryData(catalogManifestQueryOptions()),
      context.queryClient.ensureQueryData(catalogPageQueryOptions("christmas", 1)),
    ]);
    return page;
  },
  head: ({ loaderData }) => gamesCollectionHead("/games/tags/christmas", "Christmas games | Fresh Games", "Explore festive puzzles, holiday adventures, and Christmas games from the catalog.", Boolean(loaderData)),
  component: CatalogPage,
  errorComponent: CatalogError,
  notFoundComponent: () => <main className="game-player-missing"><h1>Collection not found</h1><Link to="/games">Browse all games</Link></main>,
});

function CatalogPage() {
  const { q } = Route.useSearch();
  const navigate = Route.useNavigate();
  return <GamePortal collection="christmas" title="Christmas games" description="Explore festive puzzles, holiday adventures, and Christmas games from the catalog."
    searchQuery={q ?? ""}
    onSearchChange={(query) => void navigate({ to: ".", replace: true, resetScroll: false, search: query ? { q: query } : {} })} />;
}

function CatalogError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return <main className="game-player-missing"><h1>The games didn’t load</h1>
    <p>Please try loading the catalog again.</p>
    <button type="button" onClick={() => { void router.invalidate(); reset(); }}>Try again</button>
    <Link to="/games">Browse all games</Link></main>;
}
