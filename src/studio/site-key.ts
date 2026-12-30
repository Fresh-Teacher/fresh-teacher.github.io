/** The name the Studio uses for a title that is already in his website's own list. Same on the server and in the browser. */
import { baseVjName, normalizeMovieTitle, vjSlug } from "@/lib/freshflix/luganda-shared";
export const movieKey = (title: string, year: unknown, vj = "") =>
  vj
    ? `m:${normalizeMovieTitle(title)}-${year ?? ""}-${vjSlug(baseVjName(vj))}`
    : `o:${normalizeMovieTitle(title)}-${year ?? ""}`;
export const seriesKey = (slug: string) => `s:${slug}`;
/** One exact video link in his list, so a dead link can be replaced. */
export const linkKey = (href: string) => `h:${href}`;
