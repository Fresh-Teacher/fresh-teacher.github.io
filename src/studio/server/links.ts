/** Adding movies and series by link: one, or hundreds pasted at once. Nothing is uploaded and no code is changed. */
import { hasLocalSeries, listLugandaSeries } from "@/lib/freshflix/luganda-series";
import { findLugandaStreams, normalizeMovieTitle } from "@/lib/freshflix/luganda-movies";
import type { Env, Statement } from "./env";
import type { Manager } from "./auth";
import { GENRES, POSTER, RATINGS } from "./movies";
import { onSite } from "./reelplexi";
import {
  audit,
  bool,
  fail,
  int,
  j,
  matchKey,
  now,
  readJson,
  slug,
  str,
  weblink,
  type Body,
} from "./util";

export type Episode = { season: number; episode: number; url: string; download: string };
export const vjName = (v: string) =>
  v
    .toLowerCase()
    .replace(/^\s*vj\b/, "")
    .replace(/[^a-z0-9]/g, "");
export function readEpisodes(v: unknown): Episode[] | string {
  if (!Array.isArray(v)) return [];
  if (v.length > 3000) return "Too many episodes";
  const found = new Map<string, Episode>();
  for (const x of v as Body[]) {
    const season = int(x, "season", 0, 0, 99),
      episode = int(x, "episode", 0, 0, 2000),
      url = weblink(x["url"]),
      download = weblink(x["download"]);
    if (!season || !episode) return "Every episode needs a season and a number";
    if (!url) return `Season ${season} episode ${episode}: the link must start with https://`;
    found.set(`${season}/${episode}`, { season, episode, url, download });
  }
  return [...found.values()].sort((a, b) => a.season - b.season || a.episode - b.episode);
}
const insertEpisodes = (env: Env, id: string, list: Episode[]) =>
  env.DB.prepare(
    "INSERT INTO title_episodes(title_id,season,episode,video_url,download_url) SELECT ?1,json_extract(value,'$.season'),json_extract(value,'$.episode'),json_extract(value,'$.url'),json_extract(value,'$.download') FROM json_each(?2)",
  ).bind(id, JSON.stringify(list));

export async function links(env: Env, r: Request, me: Manager): Promise<Response> {
  if (r.method === "GET") {
    const id = new URL(r.url).searchParams.get("id") || "";
    return j({
      episodes: (
        await env.DB.prepare(
          "SELECT season,episode,video_url AS url,download_url AS download FROM title_episodes WHERE title_id=? ORDER BY season,episode",
        )
          .bind(id)
          .all<Episode>()
      ).results,
    });
  }
  if (r.method !== "POST") return fail("Not found", 404);
  const b = await readJson(r, 4_000_000),
    items = b["items"] as Body[];
  if (!Array.isArray(items) || !items.length) return fail("Nothing to add");
  if (items.length > 300) return fail("Add up to 300 titles at a time");
  const live = bool(b, "publish"),
    rights = bool(b, "rightsConfirmed"),
    force = bool(b, "force");
  if (live && !rights) return fail("Tick “I confirm distribution rights” before publishing", 409);
  const at = now(),
    roster = new Map(
      (
        await env.DB.prepare("SELECT id,name,aliases FROM vjs").all<{
          id: string;
          name: string;
          aliases: string;
        }>()
      ).results.flatMap((v) =>
        [v.name, ...v.aliases.split(/[,;/|]/)]
          .filter((n) => vjName(n))
          .map((n) => [vjName(n), v.id] as [string, string]),
      ),
    ),
    names = new Map<string, string>();
  const have = new Map(
    (
      await env.DB.prepare("SELECT id,video_url FROM titles WHERE video_url<>''").all<{
        id: string;
        video_url: string;
      }>()
    ).results.map((t) => [t.video_url, t.id]),
  );
  const work: Statement[] = [],
    results: { n: number; title: string; ok: boolean; id?: string; note: string }[] = [];
  for (const [n, x] of items.entries()) {
    const title = str(x, "title", 120),
      no = (note: string) => results.push({ n, title, ok: false, note });
    const id = str(x, "id", 60),
      series = str(x, "kind") === "Series",
      year = int(x, "year", 0, 0, 2100),
      vj = str(x, "vj", 90),
      video = weblink(x["videoUrl"]),
      poster = str(x, "posterUrl", 900);
    if (!title) {
      no("The title is missing");
      continue;
    }
    if (x["videoUrl"] && !video) {
      no("The video link must start with https://");
      continue;
    }
    if (x["downloadUrl"] && !weblink(x["downloadUrl"])) {
      no("The download link must start with https://");
      continue;
    }
    if (poster && !POSTER.test(poster) && !weblink(poster)) {
      no("The cover link must start with https://");
      continue;
    }
    const eps = series ? readEpisodes(x["episodes"]) : [];
    if (typeof eps === "string") {
      no(eps);
      continue;
    }
    if (series ? !eps.length : !video) {
      no(series ? "Add at least one episode link" : "The video link is missing");
      continue;
    }
    if (!id && video && have.has(video)) {
      no("This link was already added");
      continue;
    }
    if (
      !id &&
      !force &&
      (series
        ? listLugandaSeries().some(
            (s) =>
              hasLocalSeries(title) &&
              normalizeMovieTitle(s.title) === normalizeMovieTitle(title) &&
              vjName(s.vj) === vjName(vj),
          )
        : vj
          ? onSite({ title, year: year || null, vj }) &&
            findLugandaStreams(title, year || null).some(
              (s) => normalizeMovieTitle(s.title) === normalizeMovieTitle(title),
            )
          : onSite({ title, year: year || null, vj }))
    ) {
      no("Already on the website with this VJ");
      continue;
    }
    let vjId: string | null = null;
    if (vjName(vj)) {
      vjId = roster.get(vjName(vj)) || null;
      if (!vjId) {
        // A name he has not used before joins the VJ list by itself.
        vjId = crypto.randomUUID();
        const name = /^vj\b/i.test(vj) ? vj.replace(/^vj\b/i, "VJ") : `VJ ${vj}`;
        roster.set(vjName(vj), vjId);
        names.set(vjId, name);
        work.push(
          env.DB.prepare(
            "INSERT INTO vjs(id,slug,name,created_at,updated_at) VALUES(?,?,?,?,?)",
          ).bind(vjId, `${slug(name)}-${vjId.slice(0, 8)}`, name, at, at),
        );
      }
    }
    const y = year >= 1900 ? year : new Date().getUTCFullYear(),
      tid = id || crypto.randomUUID();
    if (id && !(await env.DB.prepare("SELECT 1 FROM titles WHERE id=?").bind(id).first())) {
      no("This title was deleted");
      continue;
    }
    const f = [
      title,
      series ? "Series" : "Movie",
      GENRES.includes(str(x, "genre")) ? str(x, "genre") : "Drama",
      str(x, "synopsis", 2500),
      y,
      int(x, "minutes", 0, 0, 1000),
      RATINGS.has(str(x, "rating")) ? str(x, "rating") : "13+",
      str(x, "language", 50) || (vjId ? "Luganda" : "English"),
      vjId,
      poster,
      bool(x, "featured") ? 1 : 0,
      rights ? 1 : 0,
      matchKey(title, y),
      series ? "" : video,
      weblink(x["downloadUrl"]),
      live ? "published" : "draft",
      live ? at + items.length - n : null,
      at,
    ];
    if (id)
      work.push(
        env.DB.prepare(
          "UPDATE titles SET title=?,kind=?,genre=?,synopsis=?,year=?,minutes=?,rating=?,language=?,vj_id=?,poster_url=?,featured=?,rights_confirmed=?,match_key=?,video_url=?,download_url=?,status=?,published_at=COALESCE(published_at,?),updated_at=? WHERE id=?",
        ).bind(...f, id),
        env.DB.prepare("DELETE FROM title_episodes WHERE title_id=?").bind(id),
      );
    else
      work.push(
        env.DB.prepare(
          "INSERT INTO titles(id,slug,title,kind,genre,synopsis,year,minutes,rating,language,vj_id,poster_url,featured,rights_confirmed,match_key,video_url,download_url,status,published_at,updated_at,created_at,created_by) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
        ).bind(tid, `${slug(title)}-${tid.slice(0, 8)}`, ...f, at, me.email),
      );
    if (eps.length) work.push(insertEpisodes(env, tid, eps));
    if (video) have.set(video, tid);
    results.push({ n, title, ok: true, id: tid, note: "" });
  }
  const good = results.filter((x) => x.ok);
  if (!good.length)
    return j(
      { error: results[0]?.note || "Nothing was added", results },
      items.length > 1 ? 200 : 409,
    );
  // One batch is all or nothing, so a failed save never leaves half a series behind.
  await env.DB.batch(work);
  await audit(
    env,
    me.email,
    items[0]!["id"] ? "updated_movie" : live ? "added_by_link" : "saved_by_link",
    "title",
    good[0]!.id!,
    good.length > 1 ? `${good.length} titles` : good[0]!.title,
  );
  return j({ results });
}
