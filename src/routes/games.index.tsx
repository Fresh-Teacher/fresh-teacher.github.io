import { createFileRoute, Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { z } from "zod";
import { GamePortal } from "@/components/games/game-portal";
import { catalogManifestQueryOptions, catalogPageQueryOptions } from "@/lib/games/catalog";

export const Route = createFileRoute("/games/")({
  staticData: { sitemap: false },
  validateSearch: z.object({ q: z.string().optional() }),
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(catalogManifestQueryOptions()),
      context.queryClient.ensureQueryData(catalogPageQueryOptions("all", 1)),
    ]);
  },
  head: () => ({ meta: [
    { title: "Free online games | Fresh Games" },
    { name: "description", content: "Discover thousands of browser games. Browse by category or search for your next favorite." },
    { property: "og:title", content: "Free online games | Fresh Games" },
    { property: "og:description", content: "Discover thousands of browser games. Browse by category or search for your next favorite." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: CatalogPage,
  errorComponent: CatalogError,
  notFoundComponent: () => <main className="game-player-missing"><h1>Collection not found</h1><Link to="/games">Browse all games</Link></main>,
});

function CatalogPage() {
  const { q } = Route.useSearch();
  const navigate = Route.useNavigate();
  return <GamePortal collection="all" title="Free online games" description="Discover thousands of browser games. Browse by category or search for your next favorite."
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
