import { useEffect } from "react";
import { createFileRoute, Link, Outlet, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { PortalChrome } from "@/components/games/portal-chrome";
import { catalogManifestQueryOptions, catalogPageQueryOptions } from "@/lib/games/catalog";
import { useIsolateFromLibraryStyles } from "@/lib/isolate-library-styles";

const title = "Play Free Online Games 🕹️ Fresh Games";
const description = "🎮 Play thousands of free online games at Fresh Games: arcade games, puzzle games, action games, sports games, shooting games, and more in your browser!";

export const Route = createFileRoute("/games")({
  staticData: { sitemap: false },
  loader: async ({ context }) => {
    await Promise.all([context.queryClient.ensureQueryData(catalogManifestQueryOptions()), context.queryClient.ensureQueryData(catalogPageQueryOptions("all", 1))]);
  },
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { name: "author", content: "Fresh Games" },
      { name: "application-name", content: "Fresh Games" },
      { property: "og:site_name", content: "Fresh Games" },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: GamesLayout,
  errorComponent: GamesError,
  notFoundComponent: GamesNotFound,
});

function GamesLayout() {
  useIsolateFromLibraryStyles();
  // Fresh Games keeps its own light/dark choice on <html>; drop it when leaving the section.
  useEffect(() => () => { delete document.documentElement.dataset["theme"]; }, []);
  return <PortalChrome><Outlet /></PortalChrome>;
}

function GamesNotFound() {
  return <main className="game-player-missing"><h1>Page not found</h1>
    <p>The page you're looking for doesn't exist or has been moved.</p>
    <Link to="/games">Browse all games</Link></main>;
}

function GamesError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return <main className="game-player-missing"><h1>The games didn’t load</h1>
    <p>Please try loading the catalog again.</p>
    <button type="button" onClick={() => { void router.invalidate(); reset(); }}>Try again</button>
    <Link to="/games">Browse all games</Link></main>;
}
