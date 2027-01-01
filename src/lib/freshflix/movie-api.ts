import * as server from "./tmdb.functions";
import type * as Catalog from "./movie-catalog";

// Static builds (VITE_MOVIE_DATA_ORIGIN set) call the catalog directly through the public proxy;
// the normal app uses server functions. The dynamic import keeps the catalog out of the normal client bundle.
// GitHub Pages builds (site URL on github.io) have no server either, so they read bundled catalogs directly.
const STATIC =
  Boolean(import.meta.env["VITE_MOVIE_DATA_ORIGIN"]) ||
  import.meta.env["VITE_GITHUB_PAGES"] === "true" ||
  String(import.meta.env["VITE_PUBLIC_SITE_URL"] ?? "").includes("github.io");
const catalog = () => import("./movie-catalog");

export const getHome = () => (STATIC ? catalog().then((m) => m.getHome()) : server.getHome());
export const getHomeMore = () => (STATIC ? catalog().then((m) => m.getHomeMore()) : server.getHomeMore());
export const getExplorePage = (i: Parameters<typeof Catalog.getExplorePage>[0]) =>
  STATIC ? catalog().then((m) => m.getExplorePage(i)) : server.getExplorePage(i);
export const getCategoryPage = (i: Parameters<typeof Catalog.getCategoryPage>[0]) =>
  STATIC ? catalog().then((m) => m.getCategoryPage(i)) : server.getCategoryPage(i);
export const searchMedia = (i: Parameters<typeof Catalog.searchMedia>[0]) =>
  STATIC ? catalog().then((m) => m.searchMedia(i)) : server.searchMedia(i);
export const getDetail = (i: Parameters<typeof Catalog.getDetail>[0]) =>
  STATIC ? catalog().then((m) => m.getDetail(i)) : server.getDetail(i);
export const getLocalDetail = (i: Parameters<typeof Catalog.getLocalDetail>[0]) =>
  STATIC ? catalog().then((m) => m.getLocalDetail(i)) : server.getLocalDetail(i);
export const searchLocalCatalog = (i: Parameters<typeof Catalog.searchLocalCatalog>[0]) =>
  STATIC ? catalog().then((m) => m.searchLocalCatalog(i)) : server.searchLocalCatalog(i);
export const getSeriesList = () => (STATIC ? catalog().then((m) => m.getSeriesList()) : server.getSeriesList());
