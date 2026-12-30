/** Turns pasted text into movies: plain links, rows from a spreadsheet, or a block of his old list. Nothing is sent anywhere. */
import { episodeUrl, type LugandaSeries } from "@/lib/freshflix/series-episodes";
import { youtubeMovieUrl } from "@/lib/freshflix/playback-source";
import { fromFilename, type KnownVj } from "./movie-autofill";
import { GENRES } from "./Upload";

export type Ep = { season: number; episode: number; url: string; download: string };
export type Row = {
  title: string;
  year: number;
  vj: string;
  genre: string;
  kind: "Movie" | "Series";
  videoUrl: string;
  downloadUrl: string;
  posterUrl: string;
  synopsis: string;
  episodes: Ep[];
};
export const emptyRow = (): Row => ({
  title: "",
  year: 0,
  vj: "",
  genre: "",
  kind: "Movie",
  videoUrl: "",
  downloadUrl: "",
  posterUrl: "",
  synopsis: "",
  episodes: [],
});
const URL_RX = /^https?:\/\/\S+$/i,
  IMAGE = /\.(jpe?g|png|webp|gif|avif)(?:[?#]|$)|image\.tmdb\.org/i;
const TMDB: Record<number, string> = {
  28: "Action",
  35: "Comedy",
  878: "Sci-Fi",
  27: "Horror",
  10749: "Romance",
  16: "Animation",
  53: "Thriller",
  80: "Crime",
  12: "Adventure",
  99: "Documentary",
  10751: "Family",
  14: "Fantasy",
  18: "Drama",
  9648: "Mystery",
};
const genreOf = (v: string) =>
  /^science fiction$/i.test(v.trim())
    ? "Sci-Fi"
    : GENRES.find((g) => g.toLowerCase() === v.trim().toLowerCase()) || "";

/** The title, VJ, year and episode hidden in a link such as ".../Oceans Eleven by Vj Tom - Mobifliks.com.mp4". */
export function fromLink(link: string, vjs: KnownVj[]) {
  // A YouTube address holds no title, so nothing is guessed from it.
  if (youtubeMovieUrl(link)) return { title: "", vj: "", year: 0, genre: "", season: 0, episode: 0 };
  let name = link;
  try {
    const u = new URL(link),
      file = [...u.searchParams.values()].find((v) => /\.(mp4|mkv|webm|m4v|m3u8|avi)$/i.test(v));
    name = decodeURIComponent((file || u.pathname).split("/").pop() || "");
  } catch {
    /* an unusual link: use it as it is */
  }
  name = name
    .replace(/\.(mp4|mkv|webm|m4v|m3u8|avi|mov|php)$/i, "")
    .replace(/[\s_-]+[a-z0-9-]+\.(com|net|org|info|tv|ug|app|software)$/i, "")
    .replace(/\+/g, " ");
  const ep = /s(?:eason)?\s*(\d{1,2})[\s._-]*e(?:p(?:isode)?)?\s*(\d{1,4})/i.exec(name),
    part = /\bpart\s*(\d+)\b/i.exec(name),
    // A VJ who is not in the list yet is still recognised: "by VJ Name".
    unknown = /\bvj[\s._]+([a-z]+)/i.exec(name.replace(/_/g, " "));
  const d = fromFilename(name, vjs);
  let title = d.title;
  const vj =
    d.vj?.vjName || (unknown ? `VJ ${unknown[1]![0]!.toUpperCase()}${unknown[1]!.slice(1)}` : "");
  if (!d.vj && unknown) title = title.replace(new RegExp(`\\b${unknown[1]}\\b`, "i"), " ");
  title = title
    .replace(/\s+by\s*$/i, "")
    .replace(/\s+/g, " ")
    .trim();
  return {
    title: part ? `${title} Part ${part[1]}` : title,
    vj,
    year: d.year || 0,
    genre: d.genre || "",
    season: ep ? Number(ep[1]) : 0,
    episode: ep ? Number(ep[2]) : 0,
  };
}
function cells(line: string): string[] {
  const sep = line.includes("\t") ? "\t" : line.includes("|") ? "|" : ",";
  const out: string[] = [];
  let cell = "",
    quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i]!;
    if (c === '"') {
      if (quoted && line[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = !quoted;
    } else if (c === sep && !quoted) {
      out.push(cell.trim());
      cell = "";
    } else cell += c;
  }
  return [...out, cell.trim()];
}
const HEAD: Record<string, keyof Row> = {
  title: "title",
  name: "title",
  movie: "title",
  year: "year",
  vj: "vj",
  translator: "vj",
  category: "genre",
  genre: "genre",
  video: "videoUrl",
  link: "videoUrl",
  url: "videoUrl",
  href: "videoUrl",
  "video link": "videoUrl",
  "movie link": "videoUrl",
  download: "downloadUrl",
  "download link": "downloadUrl",
  cover: "posterUrl",
  poster: "posterUrl",
  image: "posterUrl",
  thumbnail: "posterUrl",
  "cover link": "posterUrl",
  description: "synopsis",
  synopsis: "synopsis",
  overview: "synopsis",
};
function put(r: Row, k: keyof Row, v: string) {
  if (k === "year") r.year = Number(v.match(/\d{4}/)?.[0]) || 0;
  else if (k === "genre") r.genre = genreOf(v.split(/[,/]/)[0] || "");
  else if (k !== "kind" && k !== "episodes") r[k] = v;
}
/** Without a heading row, each piece is recognised by what it looks like, in any order. */
function guess(parts: string[]): Row {
  const r = emptyRow();
  for (const p of parts) {
    if (!p) continue;
    if (URL_RX.test(p)) {
      if (IMAGE.test(p) && !r.posterUrl) r.posterUrl = p;
      else if (!r.videoUrl) r.videoUrl = p;
      else if (!r.downloadUrl) r.downloadUrl = p;
    } else if (/^(19|20)\d{2}$/.test(p) && !r.year && r.title) r.year = Number(p);
    else if (/^vj\b/i.test(p) && !r.vj) r.vj = p;
    else if (genreOf(p) && !r.genre && r.title) r.genre = genreOf(p);
    else if (!r.title) r.title = p;
    else if (!r.synopsis) r.synopsis = p;
  }
  return r;
}
function fromJson(text: string): Row[] | null {
  const t = text.trim().replace(/,\s*$/, "");
  if (!/^[[{]/.test(t)) return null;
  let list: unknown;
  for (const candidate of [t, `[${t}]`])
    try {
      list = JSON.parse(candidate);
      break;
    } catch {
      /* try the next way */
    }
  if (!list) throw Error("This looks like code, but a bracket or comma is missing.");
  return (Array.isArray(list) ? list : [list]).map((x: Record<string, unknown>) => {
    const s = (k: string) => (typeof x[k] === "string" ? (x[k] as string) : ""),
      ids = Array.isArray(x["genreIds"]) ? (x["genreIds"] as number[]) : [],
      names = Array.isArray(x["genres"]) ? (x["genres"] as string[]) : [];
    const poster = [s("thumbnail"), s("poster"), s("image")].find((v) => /^https:/.test(v)) || "",
      r: Row = {
        ...emptyRow(),
        title: s("title"),
        year: Number(x["year"]) || 0,
        vj: s("vj"),
        genre:
          names.map((n) => genreOf(String(n))).find(Boolean) ||
          ids.map((n) => TMDB[n]).find(Boolean) ||
          "",
        videoUrl: s("href") || s("video") || s("url"),
        downloadUrl: s("download"),
        posterUrl: poster,
        synopsis: s("overview") || s("description"),
      };
    if (Array.isArray(x["seasons"])) {
      const show = x as unknown as LugandaSeries;
      r.kind = "Series";
      r.episodes = show.seasons.flatMap((season, i) =>
        Array.from({ length: Number(season.episodes) || season.urls?.length || 0 }, (_, n) => ({
          season: season.season || i + 1,
          episode: n + 1,
          url: season.urls?.[n] ?? episodeUrl({ ...show, template: show.template || "" }, i, n + 1),
          download: season.downloads?.[n] ?? "",
        })).filter((e) => e.url),
      );
    }
    return r;
  });
}
export function parsePaste(text: string, vjs: KnownVj[]): Row[] {
  const json = fromJson(text);
  if (json) return json;
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (!lines.length) return [];
  const head = cells(lines[0]!).map((c) => HEAD[c.toLowerCase()]),
    titled = head.filter(Boolean).length >= 2 && !/https?:\/\//i.test(lines[0]!);
  const rows: Row[] = [],
    shows = new Map<string, Row>();
  for (const line of titled ? lines.slice(1) : lines) {
    // A single link may itself contain commas, so it is never split.
    const parts = URL_RX.test(line) && !line.includes("|") ? [line] : cells(line);
    const r = titled ? emptyRow() : guess(parts);
    if (titled) parts.forEach((p, i) => head[i] && put(r, head[i]!, p));
    if (r.videoUrl) {
      const f = fromLink(r.videoUrl, vjs);
      if (!r.title && f.episode) {
        const k = `${f.title}|${f.vj}`.toLowerCase();
        let show = shows.get(k);
        if (!show) {
          show = {
            ...r,
            title: f.title,
            vj: r.vj || f.vj,
            year: f.year,
            genre: f.genre,
            kind: "Series",
            videoUrl: "",
            downloadUrl: "",
          };
          shows.set(k, show);
          rows.push(show);
        }
        show.episodes.push({
          season: f.season || 1,
          episode: f.episode,
          url: r.videoUrl,
          download: r.downloadUrl,
        });
        continue;
      }
      r.title ||= f.title;
      r.vj ||= f.vj;
      r.year ||= f.year;
      r.genre ||= f.genre;
    }
    if (r.title || r.videoUrl) rows.push(r);
  }
  return rows;
}
/** "One link per line" for a season. A second link after "|" is the download. {n} makes a whole season from one link. */
export function parseEpisodes(text: string, season: number, start = 1): Ep[] {
  let n = start;
  return text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const [url = "", download = ""] = l.split("|").map((x) => x.trim());
      return { season, episode: n++, url, download };
    });
}
export const pattern = (link: string, from: number, to: number) =>
  Array.from({ length: Math.max(0, Math.min(500, to - from + 1)) }, (_, i) =>
    link.replaceAll("{n}", String(from + i)),
  ).join("\n");
