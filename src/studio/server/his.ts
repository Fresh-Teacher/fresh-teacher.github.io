/** Decides how his website's own list is shown: hidden titles, new covers, replaced links, extra episodes,
 * and which old copies step out while API movies lead. His files are only read, never changed. */
import {
  findLocalMovie,
  findLugandaStreams,
  findNonTranslatedStreams,
  normalizeMovieTitle,
} from "@/lib/freshflix/luganda-movies";
import { episodeUrl, findLocalSeries, listLugandaSeries } from "@/lib/freshflix/luganda-series";
import type { LugandaSeries } from "@/lib/freshflix/luganda-series";
import type { MediaCardData, MediaDetail } from "@/lib/freshflix/movie-catalog";
import { linkKey, movieKey, seriesKey } from "../site-key";
import type { Manager } from "./auth";
import { studioEnv, type Env } from "./env";
import { withKeys } from "./keys";
import { readEpisodes, vjName, type Episode } from "./links";
import { apiPublic, oldMode } from "./reelplexi";
import { audit, bool, fail, getSetting, j, now, readJson, setSetting, str, weblink } from "./util";

type Change = { hidden: boolean; poster: string; video: string; episodes: Episode[] };
type Plan = {
  changes: Map<string, Change>;
  rows: Set<string>;
  /** API titles lead: his copies of these step out. */
  copies: Set<string>;
  /** Only API and Studio titles are shown. */
  alone: boolean;
};
const NONE: Plan = { changes: new Map(), rows: new Set(), copies: new Set(), alone: false };
let memo: { at: number; plan: Plan } | null = null;
export const forgetPlan = () => {
  memo = null;
};

/** His copy of an API title: the same name and VJ, and the same year (or one year apart, as sources often differ). */
async function copiesOf(env: Env) {
  const out = new Set<string>();
  const [movies, series] = await env.DB.batch([
    env.DB.prepare("SELECT title,year,vj FROM catalog_items WHERE hidden=0 AND on_site=1"),
    env.DB.prepare("SELECT title,vj FROM catalog_series WHERE hidden=0 AND on_site=1"),
  ]);
  for (const t of movies!.results as { title: string; year: number | null; vj: string }[]) {
    const name = normalizeMovieTitle(t.title),
      vj = /^non.?translated$/i.test(t.vj) ? "" : vjName(t.vj);
    for (const x of vj
      ? findLugandaStreams(t.title, t.year)
      : findNonTranslatedStreams(t.title, t.year))
      if (normalizeMovieTitle(x.title) === name && (!vj || vjName(x.vj.replace(/·.*$/, "")) === vj))
        out.add(movieKey(x.title, x.year, x.vj));
  }
  const shows = new Set(
    (series!.results as { title: string; vj: string }[]).map(
      (t) => `${normalizeMovieTitle(t.title)}|${vjName(t.vj)}`,
    ),
  );
  for (const x of listLugandaSeries())
    if (shows.has(`${normalizeMovieTitle(x.title)}|${vjName(x.vj)}`)) out.add(seriesKey(x.slug));
  return out;
}
async function plan(): Promise<Plan> {
  if (memo && now() - memo.at < 20_000) return memo.plan;
  const bare = studioEnv();
  if (!bare) return NONE;
  try {
    const env = await withKeys(bare);
    const rows = (await env.DB.prepare("SELECT * FROM site_changes").all<Record<string, unknown>>())
      .results;
    const api = await apiPublic(env),
      mode = api ? await oldMode(env) : "none";
    const next: Plan = {
      changes: new Map(
        rows.map((x) => [
          String(x["item_key"]),
          {
            hidden: !!x["hidden"],
            poster: String(x["poster_url"] || ""),
            video: String(x["video_url"] || ""),
            episodes: JSON.parse(String(x["episodes"] || "[]")) as Episode[],
          },
        ]),
      ),
      rows: new Set(JSON.parse((await getSetting(env, "hidden_rows")) || "[]") as string[]),
      copies: mode === "copies" ? await copiesOf(env) : new Set(),
      alone: mode === "all",
    };
    memo = { at: now(), plan: next };
    return next;
  } catch (e) {
    // His website keeps working exactly as before if the Studio's database has a problem.
    console.error(
      JSON.stringify({ event: "site_changes_failed", error: e instanceof Error ? e.message : "" }),
    );
    return memo?.plan ?? NONE;
  }
}
const his = (id: number) => id < 0 && id > -10_000_000_000;
function keyOf(c: MediaCardData): string | null {
  if (!his(c.id)) return null;
  if (c.kind === "tv") {
    const s = findLocalSeries(c.id);
    return s ? seriesKey(s.slug) : null;
  }
  const m = findLocalMovie(c.id);
  return m ? movieKey(m.title, m.year, m.vj === "" ? "" : c.lugandaVj || m.vj) : null;
}
/** The card as visitors should see it, or null when it is hidden. */
function dress(p: Plan, c: MediaCardData): MediaCardData | null {
  const key = keyOf(c);
  if (!key) return c;
  const x = p.changes.get(key);
  if (x?.hidden || p.alone || p.copies.has(key)) return null;
  return x?.poster ? { ...c, poster: x.poster, backdrop: x.poster, thumbnail: x.poster } : c;
}
const isNone = (p: Plan) => !p.changes.size && !p.copies.size && !p.alone;
const cards = (p: Plan, list: MediaCardData[]) =>
  isNone(p) ? list : list.map((c) => dress(p, c)).filter((c): c is MediaCardData => !!c);

export async function arrangeCards(list: MediaCardData[]) {
  return cards(await plan(), list);
}
type Row = { title: string; items: MediaCardData[] };
export async function arrangeHome<T extends { rows: Row[]; hero?: MediaCardData | null }>(
  home: T,
): Promise<T> {
  const p = await plan();
  if (isNone(p) && !p.rows.size) return home;
  return {
    ...home,
    ...(home.hero ? { hero: dress(p, home.hero) } : {}),
    rows: home.rows
      .filter((r) => !p.rows.has(r.title))
      .map((r) => ({ ...r, items: cards(p, r.items) }))
      .filter((r) => r.items.length),
  };
}
/** True when his older list is switched off completely, so its empty pages are not walked through. */
export const hisListOff = async () => (await plan()).alone;

function withEpisodes(show: LugandaSeries, extra: Episode[]): LugandaSeries {
  if (!extra.length) return show;
  const seasons = show.seasons.map((s, i) => ({
    ...s,
    urls: Array.from({ length: s.episodes }, (_, n) => episodeUrl(show, i, n + 1)),
  }));
  for (const e of extra) {
    let s = seasons.find((x) => x.season === e.season);
    if (!s) seasons.push((s = { season: e.season, episodes: 0, urls: [] }));
    while (s.urls.length < e.episode) s.urls.push("");
    s.urls[e.episode - 1] = e.url;
    s.episodes = s.urls.length;
    if (e.download || s.downloads) {
      const d = (s.downloads ??= [...s.urls]);
      while (d.length < s.urls.length) d.push(s.urls[d.length] || "");
      d[e.episode - 1] = e.download || e.url;
    }
  }
  return { ...show, seasons: seasons.sort((a, b) => a.season - b.season) };
}
/** Movie and series pages. An old copy that stepped out still opens for people who saved its address; a hidden title does not. */
export async function arrangeDetail(d: MediaDetail): Promise<MediaDetail> {
  const p = await plan();
  if (!p.changes.size) return d;
  const change = (k: string) => p.changes.get(k),
    gone = () => new Error("Movie or series is unavailable");
  if (d.series) {
    const x = change(seriesKey(d.series.show.slug));
    if (x?.hidden) throw gone();
    const show = withEpisodes(
      x?.poster ? { ...d.series.show, thumbnail: x.poster } : d.series.show,
      x?.episodes ?? [],
    );
    return {
      ...d,
      ...(x?.poster ? { poster: x.poster, backdrop: x.poster } : {}),
      series: { show, more: cards(p, d.series.more), others: cards(p, d.series.others) },
    };
  }
  if (!d.streams?.length) return d;
  const source = d.streamsTranslated
      ? findLugandaStreams(d.title, d.year)
      : findNonTranslatedStreams(d.title, d.year),
    keys = new Map(source.map((s) => [s.href, movieKey(s.title, s.year, s.vj)]));
  const kept = d.streams.filter((s) => !change(keys.get(s.href) || "")?.hidden);
  if (!kept.length && d.id < 0) throw gone();
  const poster = kept.map((s) => change(keys.get(s.href) || "")?.poster).find(Boolean);
  return {
    ...d,
    ...(poster ? { poster, backdrop: poster, thumbnail: poster } : {}),
    streams: kept.map((s) => ({ ...s, href: change(linkKey(s.href))?.video || s.href })),
  };
}

/** The Studio's page for titles already on the website. */
export async function siteChanges(env: Env, r: Request, me: Manager): Promise<Response> {
  if (r.method === "GET")
    return j({
      changes: (
        await env.DB.prepare(
          "SELECT item_key AS key,hidden,poster_url AS poster,video_url AS video,episodes FROM site_changes",
        ).all<{ episodes: string }>()
      ).results.map((x) => ({ ...x, episodes: JSON.parse(x.episodes) as Episode[] })),
    });
  const b = await readJson(r, 1_000_000),
    keys = (Array.isArray(b["keys"]) ? b["keys"] : [b["key"]]) as unknown[];
  if (
    !keys.length ||
    keys.length > 200 ||
    keys.some((k) => typeof k !== "string" || !/^[mosh]:.{1,1000}$/s.test(k))
  )
    return fail("Choose a title first");
  const title = str(b, "title", 160);
  if (str(b, "action", 20) === "reset") {
    await env.DB.batch(
      keys.map((k) => env.DB.prepare("DELETE FROM site_changes WHERE item_key=?").bind(k)),
    );
    await audit(env, me.email, "restored_title", "site", String(keys[0]).slice(0, 200), title);
    forgetPlan();
    return j({ ok: true });
  }
  // Only what was sent is changed; the rest of the row stays.
  const set: [string, unknown][] = [];
  if ("hidden" in b) set.push(["hidden", bool(b, "hidden") ? 1 : 0]);
  for (const [k, col] of [
    ["poster", "poster_url"],
    ["video", "video_url"],
  ] as const)
    if (k in b) {
      if (b[k] && !weblink(b[k])) return fail("The link must start with https://");
      set.push([col, weblink(b[k])]);
    }
  if ("episodes" in b) {
    const e = readEpisodes(b["episodes"]);
    if (typeof e === "string") return fail(e);
    set.push(["episodes", JSON.stringify(e)]);
  }
  if (!set.length) return fail("Nothing to change");
  const cols = set.map(([c]) => c);
  await env.DB.batch(
    keys.map((k) =>
      env.DB.prepare(
        `INSERT INTO site_changes(item_key,title,updated_by,updated_at,${cols.join(",")}) VALUES(?,?,?,?,${cols.map(() => "?").join(",")}) ON CONFLICT(item_key) DO UPDATE SET updated_by=excluded.updated_by,updated_at=excluded.updated_at,${cols.map((c) => `${c}=excluded.${c}`).join(",")}`,
      ).bind(k, title, me.email, now(), ...set.map(([, v]) => v)),
    ),
  );
  await audit(
    env,
    me.email,
    "hidden" in b ? (bool(b, "hidden") ? "hid_title" : "showed_title") : "changed_title",
    "site",
    String(keys[0]).slice(0, 200),
    keys.length > 1 ? `${keys.length} titles` : title,
  );
  forgetPlan();
  return j({ ok: true });
}
/** Which shelves of the front page are shown. */
export async function frontPage(env: Env, r: Request, me: Manager): Promise<Response> {
  const saved = JSON.parse((await getSetting(env, "hidden_rows")) || "[]") as string[];
  if (r.method === "GET") {
    const c = await import("@/lib/freshflix/movie-catalog");
    const { studioRows } = await import("./public-movies");
    const [a, b, s] = await Promise.all([c.getHome(), c.getHomeMore(), studioRows()]);
    const rows = [...s, ...a.rows, ...b.rows].map((x) => ({
      title: x.title,
      items: x.items.length,
    }));
    // A hidden shelf that is empty today must still be possible to bring back.
    for (const t of saved) if (!rows.some((x) => x.title === t)) rows.push({ title: t, items: 0 });
    return j({ rows, hidden: saved });
  }
  const b = await readJson(r),
    title = str(b, "title", 120);
  if (!title) return fail("Choose a shelf");
  const next = new Set(saved);
  if (bool(b, "hidden")) next.add(title);
  else next.delete(title);
  await setSetting(env, "hidden_rows", JSON.stringify([...next].slice(0, 200)));
  await audit(
    env,
    me.email,
    bool(b, "hidden") ? "hid_shelf" : "showed_shelf",
    "setting",
    "front",
    title,
  );
  forgetPlan();
  return j({ hidden: [...next] });
}
