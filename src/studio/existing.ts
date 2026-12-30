/** Reads the public movie list already on his website. The files are only read. How a title is shown can be
 * changed from the Studio; that is saved in the Studio's own database. */
import { MAASOKULUTIMBE_ONLY, visibleMovieSources } from "@/lib/freshflix/catalog-visibility";
import { movieKey, seriesKey } from "./site-key";
const RAW =
  "https://raw.githubusercontent.com/Fresh-Teacher/fresh-teacher.github.io/main/src/data/freshflix/";
export type Existing = {
  key: string;
  /** The video link, for movies. */
  href?: string;
  poster?: string;
  title: string;
  year?: number;
  vj: string;
  kind: "Movie" | "Non-translated" | "Series";
  cover: boolean;
  episodes?: number;
};
const picture = (x: any) => {
  const p = String(x.poster || "");
  if (/^\/[\w-]+\.(jpg|png)$/i.test(p)) return `https://image.tmdb.org/t/p/w185${p}`;
  const t = String(x.thumbnail || "");
  return /^(https:\/\/|\/)/.test(t) ? t : "";
};
export async function loadExisting(): Promise<{
  rows: Existing[];
  counts: { movies: number; nonTranslated: number; series: number; episodes: number };
}> {
  const get = async (f: string) => {
    const r = await fetch(RAW + f);
    if (!r.ok) throw Error("The movie list could not be read right now. Please try again.");
    return r.json();
  };
  // The website can hide its older list with one switch of its own; the Studio then shows the same titles as the website.
  const none = Promise.resolve([] as any[]),
    old = (f: string): Promise<any[]> => (MAASOKULUTIMBE_ONLY ? none : get(f));
  const [m0, n0, s, added] = await Promise.all([
    old("luganda-movies.json"),
    old("non-translated-movies.json"),
    old("luganda-series.json"),
    get("maasokulutimbe-movies.json") as Promise<{ translated: any[]; original: any[] }>,
  ]);
  const m = visibleMovieSources(m0, added.translated),
    n = visibleMovieSources(n0, added.original);
  const eps = (x: any) =>
    (x.seasons || []).reduce((a: number, y: any) => a + (Number(y.episodes) || 0), 0);
  const rows: Existing[] = [
    ...m.map((x) => ({
      key: movieKey(String(x.title), x.year, String(x.vj || "")),
      href: String(x.href || ""),
      poster: picture(x),
      title: String(x.title),
      year: x.year,
      vj: String(x.vj || ""),
      kind: "Movie" as const,
      cover: !!(x.poster || x.thumbnail),
    })),
    ...n.map((x) => ({
      key: movieKey(String(x.title), x.year),
      href: String(x.href || ""),
      poster: picture(x),
      title: String(x.title),
      year: x.year,
      vj: "",
      kind: "Non-translated" as const,
      cover: !!(x.poster || x.thumbnail),
    })),
    ...s.map((x) => ({
      key: seriesKey(String(x.slug)),
      poster: picture(x),
      title: String(x.title),
      vj: String(x.vj || ""),
      kind: "Series" as const,
      cover: !!x.thumbnail,
      episodes: eps(x),
    })),
  ];
  return {
    rows,
    counts: {
      movies: m.length,
      nonTranslated: n.length,
      series: s.length,
      episodes: s.reduce((a, x) => a + eps(x), 0),
    },
  };
}
