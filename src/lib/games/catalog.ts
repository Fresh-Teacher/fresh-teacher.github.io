import { queryOptions } from "@tanstack/react-query";

import { getCatalogManifestFn, getCatalogPageFn, getGamePageFn } from "./catalog.functions";
import { createCatalogReader } from "./catalog-reader";

// Lists are read as plain files in the browser, so a phone keeps them and pays for each
// list once; the server reads the same files while it renders the first page. GitHub Pages
// builds (the Pages flag or legacy github.io site URL) have no server, so there the game page is read that way too.
const SERVER = import.meta.env.SSR;
const STATIC = import.meta.env["VITE_GITHUB_PAGES"] === "true"
  || String(import.meta.env["VITE_PUBLIC_SITE_URL"] ?? "").includes("github.io");
const browserCatalog = createCatalogReader(async <T,>(pathname: string) => {
  const response = await fetch(pathname, { headers: { Accept: "application/json" } });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error("The game catalog could not be read");
  return (await response.json()) as T;
});
const collectionPattern = /^(all|christmas|winter|category\/[a-z0-9-]+)$/;
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function catalogPageQueryOptions(collection: string, page = 1) {
  return queryOptions({
    queryKey: ["catalog", "page", collection, page],
    queryFn: () => {
      if (SERVER) return getCatalogPageFn({ data: { collection, page } });
      if (!collectionPattern.test(collection) || !Number.isInteger(page) || page < 1) throw new Error("Invalid catalog request");
      return browserCatalog.readCatalogPage(collection, page);
    },
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: 5 * 60_000,
  });
}

export function catalogManifestQueryOptions() {
  return queryOptions({
    queryKey: ["catalog", "manifest"],
    queryFn: () => (SERVER ? getCatalogManifestFn() : browserCatalog.readCatalogManifest()),
    staleTime: Number.POSITIVE_INFINITY,
  });
}

export function gamePageQueryOptions(slug: string) {
  return queryOptions({
    queryKey: ["catalog", "game", slug],
    queryFn: () => {
      if (!STATIC) return getGamePageFn({ data: { slug } });
      if (!slugPattern.test(slug)) throw new Error("Invalid game request");
      return browserCatalog.readGamePage(slug);
    },
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: 5 * 60_000,
  });
}
