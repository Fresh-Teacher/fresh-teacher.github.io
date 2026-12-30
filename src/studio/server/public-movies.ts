/** Published Studio movies, in the exact shape Fresh TV's own pages already use.
 * They are added beside the bundled catalogue; nothing in that catalogue is changed. */
import { STUDIO_CATEGORY } from "@/lib/freshflix/categories";
import type { MediaCardData, MediaDetail } from "@/lib/freshflix/movie-catalog";
import { FEED_PAGE_SIZE } from "@/lib/freshflix/feed-config";
import { hasLocalSeries } from "@/lib/freshflix/luganda-series";
import { studioEnv, type Env } from "./env";
import { withKeys } from "./keys";
import { vjName } from "./links";
import {
  apiPublic as apiShown,
  details,
  episodes,
  freshLink,
  hostedPlayer,
  oldMode,
  onSite,
} from "./reelplexi";
import { fail, withinLimit } from "./util";

// Bundled movies use ids down to about -4.3 billion and TMDB uses positive ids, so these two ranges are free.
const OWN = 10_000_000_000,
  API = 20_000_000_000;
type Own = {
  n: number;
  id: string;
  title: string;
  genre: string;
  synopsis: string;
  year: number;
  minutes: number;
  poster_url: string;
  vj: string | null;
  video_uid: string;
  video_url: string;
  download_url: string;
  eps: number;
};
type Api = {
  n: number;
  provider_id: string;
  title: string;
  year: number | null;
  minutes: number | null;
  genres: string;
  description: string;
  poster_url: string;
  vj: string;
  stream_type: string;
};
type Show = Omit<Api, "minutes"> & { seasons: number | null; episodes_at: number };
const OWN_SQL =
  "SELECT t.rowid AS n,t.id,t.title,t.genre,t.synopsis,t.year,t.minutes,t.poster_url,t.video_uid,t.video_url,t.download_url,(SELECT COUNT(*) FROM title_episodes e WHERE e.title_id=t.id) AS eps,v.name AS vj FROM titles t LEFT JOIN vjs v ON v.id=t.vj_id WHERE t.status='published'";
const API_SQL =
  "SELECT rowid AS n,provider_id,title,year,minutes,genres,description,poster_url,vj,stream_type FROM catalog_items WHERE hidden=0 AND match_key NOT IN (SELECT match_key FROM titles WHERE status='published')";
const SHOW_SQL =
  "SELECT rowid AS n,provider_id,title,year,seasons,genres,description,poster_url,vj,stream_type,episodes_at FROM catalog_series WHERE hidden=0 AND match_key NOT IN (SELECT match_key FROM titles WHERE status='published')";
const runtime = (m: number | null) =>
  m ? (m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`) : "";
const card = (
  id: number,
  t: { title: string; year: number | null; poster_url: string; vj: string | null },
  overview: string,
  kind: "movie" | "tv" = "movie",
): MediaCardData => {
  const vj = t.vj && !/^non.?translated$/i.test(t.vj) ? t.vj : null;
  return {
    id,
    kind,
    title: t.title,
    poster: t.poster_url || null,
    backdrop: t.poster_url || null,
    year: String(t.year || ""),
    rating: 0,
    overview,
    badge: vj ? "translated" : "non-translated",
    cardVj: vj,
    ...(vj ? { lugandaVj: vj } : {}),
  };
};
const ownCard = (t: Own) => card(-(OWN + t.n), t, t.synopsis, t.eps ? "tv" : "movie"),
  apiCard = (t: Api) => card(-(API + t.n), t, t.description),
  showCard = (t: Show) => card(-(API + t.n), t, t.description, "tv");
/** Normally API titles lead and his old copy of the same title steps out (see his.ts).
 * When the owner chose to keep every old title, an API copy of one is not offered a second time. */
type Keep = { movie: (t: Api) => boolean; show: (t: Show) => boolean; sql: string };
const keep = async (env: Env): Promise<Keep> =>
  (await oldMode(env)) === "none"
    ? { movie: (t) => !onSite(t), show: (t) => !hasLocalSeries(t.title), sql: " AND on_site=0" }
    : { movie: () => true, show: () => true, sql: "" };
async function safely<T>(fallback: T, run: (env: Env) => Promise<T>): Promise<T> {
  const env = studioEnv();
  if (!env) return fallback;
  // The website must keep working even if the Studio's database has a problem.
  try {
    return await run(await withKeys(env));
  } catch (e) {
    console.error(
      JSON.stringify({
        event: "studio_movies_failed",
        error: e instanceof Error ? e.message : String(e),
      }),
    );
    return fallback;
  }
}
export const isStudioMovie = (id: number) => id <= -OWN;

export const studioRows = () =>
  safely<{ title: string; items: MediaCardData[] }[]>([], async (env) => {
    const own = (
      await env.DB.prepare(
        `${OWN_SQL} ORDER BY t.featured DESC,t.published_at DESC LIMIT 20`,
      ).all<Own>()
    ).results;
    let api: Api[] = [],
      shows: Show[] = [];
    if (await apiShown(env)) {
      const k = await keep(env);
      const [m, t] = await env.DB.batch([
        env.DB.prepare(`${API_SQL}${k.sql} ORDER BY year DESC,first_seen_at DESC LIMIT 60`),
        env.DB.prepare(`${SHOW_SQL}${k.sql} ORDER BY year DESC,first_seen_at DESC LIMIT 40`),
      ]);
      api = (m!.results as Api[]).filter(k.movie).slice(0, 20);
      shows = (t!.results as Show[]).filter(k.show).slice(0, 20);
    }
    // API titles lead, then what was added in the Studio, then the website's own shelves.
    return [
      { title: STUDIO_CATEGORY.title, items: api.map(apiCard) },
      { title: "More new series", items: shows.map(showCard) },
      { title: "New on FreshFlix", items: own.map(ownCard) },
    ].filter((r) => r.items.length);
  });
export const studioSearch = (query: string) =>
  safely<MediaCardData[]>([], async (env) => {
    const q = query.trim().slice(0, 80);
    if (q.length < 2) return [];
    const like = `%${q.replace(/[\\%_]/g, (m) => "\\" + m)}%`;
    const own = (
      await env.DB.prepare(
        `${OWN_SQL} AND (t.title LIKE ? ESCAPE '\\' OR v.name LIKE ? ESCAPE '\\') ORDER BY t.published_at DESC LIMIT 24`,
      )
        .bind(like, like)
        .all<Own>()
    ).results;
    let api: Api[] = [],
      shows: Show[] = [];
    if (await apiShown(env)) {
      const k = await keep(env),
        match =
          " AND (title LIKE ? ESCAPE '\\' OR vj LIKE ? ESCAPE '\\') ORDER BY year DESC LIMIT 40";
      const [m, t] = await env.DB.batch([
        env.DB.prepare(API_SQL + k.sql + match).bind(like, like),
        env.DB.prepare(SHOW_SQL + k.sql + match).bind(like, like),
      ]);
      api = (m!.results as Api[]).filter(k.movie).slice(0, 24);
      shows = (t!.results as Show[]).filter(k.show).slice(0, 24);
    }
    return [...api.map(apiCard), ...shows.map(showCard), ...own.map(ownCard)];
  });
/** Every series added in the Studio or by the API, for his Luganda Series page. */
export const studioSeries = () =>
  safely<MediaCardData[]>([], async (env) => {
    const own = (
      await env.DB.prepare(
        `SELECT * FROM (${OWN_SQL}) WHERE eps>0 ORDER BY year DESC,title LIMIT 2000`,
      ).all<Own>()
    ).results;
    let shows: Show[] = [];
    if (await apiShown(env)) {
      const k = await keep(env);
      shows = (
        await env.DB.prepare(`${SHOW_SQL}${k.sql} ORDER BY year DESC,title LIMIT 5000`).all<Show>()
      ).results.filter(k.show);
    }
    // The list shows only covers and names, so the long descriptions stay out of the page.
    return [...shows.map(showCard), ...own.map(ownCard)].map((c) => ({ ...c, overview: "" }));
  });
/** All API movies, page by page, on their own category page. */
export const studioCategory = (page: number) =>
  safely(null, async (env) => {
    if (!(await apiShown(env))) return null;
    const k = await keep(env);
    const [rows, n] = await env.DB.batch([
      env.DB.prepare(
        `${API_SQL}${k.sql} ORDER BY year DESC,first_seen_at DESC,rowid LIMIT ? OFFSET ?`,
      ).bind(FEED_PAGE_SIZE, (page - 1) * FEED_PAGE_SIZE),
      env.DB.prepare(`SELECT COUNT(*) n FROM (${API_SQL}${k.sql})`),
    ]);
    const total = Number((n!.results[0] as { n: number }).n);
    return {
      slug: STUDIO_CATEGORY.slug,
      title: STUDIO_CATEGORY.title,
      description: STUDIO_CATEGORY.description,
      total,
      items: (rows!.results as Api[]).filter(k.movie).map(apiCard),
      nextPage: page * FEED_PAGE_SIZE < total ? page + 1 : null,
    };
  });
/** His genre numbers and the words used for them by Reelplexi and the Studio. */
const GENRE_WORDS: Record<number, string[]> = {
  28: ["Action"],
  35: ["Comedy"],
  878: ["Science Fiction", "Sci-Fi"],
  27: ["Horror"],
  10749: ["Romance"],
  16: ["Animation"],
  53: ["Thriller"],
  80: ["Crime"],
  12: ["Adventure"],
  99: ["Documentary"],
  10751: ["Family"],
  14: ["Fantasy"],
  18: ["Drama"],
  36: ["History"],
  10402: ["Music"],
  9648: ["Mystery"],
  10752: ["War"],
  37: ["Western"],
  10770: ["TV Movie"],
};
export type FeedFilter = { vj?: string; genreId?: number; translated?: boolean };
type FeedRow = Omit<Api, "provider_id" | "minutes" | "stream_type"> & { src: number };
/** Studio and API movies for his ordinary pages (all movies, one VJ, one genre): API first, then the Studio's own. */
export const studioFeed = (f: FeedFilter, offset: number, limit: number) =>
  safely<{ items: MediaCardData[]; total: number }>({ items: [], total: 0 }, async (env) => {
    const shown = await apiShown(env),
      k = shown ? await keep(env) : null,
      args: unknown[] = [];
    const parts = [
      `SELECT 2 AS src,n,title,year,genre_list AS genres,synopsis AS description,poster_url,COALESCE(vj,'') AS vj,published_at AS at FROM (SELECT o.*,'["'||o.genre||'"]' AS genre_list,(SELECT published_at FROM titles WHERE id=o.id) AS published_at FROM (${OWN_SQL}) o WHERE eps=0)`,
    ];
    if (k)
      parts.push(
        `SELECT 1 AS src,n,title,year,genres,description,poster_url,vj,year AS at FROM (${API_SQL}${k.sql})`,
      );
    let where = "1=1";
    if (f.vj !== undefined) {
      where += " AND replace(replace(replace(lower(vj),'vj',''),' ',''),'.','')=?";
      args.push(vjName(f.vj));
    }
    if (f.genreId !== undefined) {
      const words = GENRE_WORDS[f.genreId] ?? [];
      if (!words.length) return { items: [], total: 0 };
      where += ` AND (${words.map(() => "genres LIKE ?").join(" OR ")})`;
      args.push(...words.map((w) => `%"${w}"%`));
    }
    if (f.translated !== undefined) {
      const none = "(vj='' OR lower(replace(vj,' ','-'))='non-translated')";
      where += f.translated ? ` AND NOT ${none}` : ` AND ${none}`;
    }
    const from = `FROM (${parts.join(" UNION ALL ")}) WHERE ${where}`;
    const [rows, n] = await env.DB.batch([
      env.DB.prepare(
        `SELECT * ${from} ORDER BY src,at DESC,year DESC,n DESC LIMIT ? OFFSET ?`,
      ).bind(...args, limit, offset),
      env.DB.prepare(`SELECT COUNT(*) n ${from}`).bind(...args),
    ]);
    return {
      items: (rows!.results as FeedRow[]).map((t) =>
        card(-((t.src === 1 ? API : OWN) + t.n), t, t.description),
      ),
      total: Number((n!.results[0] as { n: number }).n),
    };
  });
/** "m3u8" or "mp4": his player chooses by the ending. Asked once per title, then remembered. */
async function ending(env: Env, table: string, t: Api | Show, path: string) {
  if (hostedPlayer(env, path)) return "player";
  if (t.stream_type) return t.stream_type;
  const link = await freshLink(env, path, "stream");
  if ("error" in link) return null;
  const type = link.hls ? "m3u8" : "mp4";
  await env.DB.prepare(`UPDATE ${table} SET stream_type=? WHERE provider_id=?`)
    .bind(type, t.provider_id)
    .run();
  return type;
}
const MEDIA = "/api/public/studio";
/** Play and download addresses for API titles. Each press gets a fresh link from Reelplexi; the key stays on the server. */
export async function apiMedia(env: Env, r: Request, path: string): Promise<Response | null> {
  const m =
    /^\/(play|player|download)\/(?:movie\/(\d{1,10})|tv\/(\d{1,10})\/(\d{1,3})\/(\d{1,4}))(?:\.(?:m3u8|mp4))?$/.exec(
      path.slice(MEDIA.length),
    );
  if (!m) return null;
  if (r.method !== "GET" && r.method !== "HEAD") return fail("Not found", 404);
  if (!(await apiShown(env))) return fail("Not found", 404);
  if (
    !(await withinLimit(env, "media", r.headers.get("cf-connecting-ip") || "local", 600, 3600_000))
  )
    return fail("Too many requests. Please try again later.", 429);
  const t = await env.DB.prepare(m[2] ? `${API_SQL} AND rowid=?` : `${SHOW_SQL} AND rowid=?`)
    .bind(Number(m[2] || m[3]))
    .first<Api | Show>();
  if (!t) return fail("Not found", 404);
  const id = encodeURIComponent(t.provider_id),
    title = m[2] ? `movie/${id}` : `tv/${id}/${Number(m[4])}/${Number(m[5])}`;
  if (m[1] === "player") {
    const url = hostedPlayer(env, title);
    return url
      ? new Response(null, {
          status: 302,
          headers: {
            Location: url,
            "Cache-Control": "no-store",
            "Referrer-Policy": "strict-origin-when-cross-origin",
          },
        })
      : fail("This title cannot be played right now.", 502);
  }
  let link = await freshLink(env, title, m[1] === "play" ? "stream" : "download");
  if (m[1] === "download" && "error" in link) {
    // Without a download link, a plain video file can still be saved from the player's address.
    const s = await freshLink(env, title, "stream");
    if ("url" in s && !s.hls) link = s;
  }
  if ("error" in link) {
    console.error(JSON.stringify({ event: "api_media_failed", title, error: link.error }));
    return m[1] === "play"
      ? fail("This title cannot be played right now.", 502)
      : new Response("This download is not available right now. You can still watch it online.", {
          status: 502,
          headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
        });
  }
  return new Response(null, {
    status: 302,
    headers: { Location: link.url, "Cache-Control": "private, max-age=600" },
  });
}
async function showDetail(env: Env, id: number): Promise<MediaDetail> {
  const t = (await apiShown(env))
    ? await env.DB.prepare(`${SHOW_SQL} AND rowid=?`)
        .bind(-id - API)
        .first<Show>()
    : null;
  if (!t) throw new Error("Movie or series is unavailable");
  const all = await episodes(env, t),
    first = all[0],
    type = first
      ? await ending(
          env,
          "catalog_series",
          t,
          `tv/${encodeURIComponent(t.provider_id)}/${first.season}/${first.episode}`,
        )
      : null;
  const seasons = [...new Set(all.map((e) => e.season))].map((season) => {
    const have = new Set(all.filter((e) => e.season === season).map((e) => e.episode)),
      episodes = Math.max(...have);
    const address = (what: string, end: string) =>
      Array.from({ length: episodes }, (_, i) =>
        type && have.has(i + 1) ? `${MEDIA}/${what}/tv/${t.n}/${season}/${i + 1}${end}` : "",
      );
    return {
      season,
      episodes,
      urls: type === "player" ? address("player", "") : address("play", `.${type}`),
      downloads: address("download", ""),
    };
  });
  const near = async (where: string, ...args: string[]) =>
    (
      await env.DB.prepare(`${SHOW_SQL} AND ${where} ORDER BY year DESC LIMIT 14`)
        .bind(...args)
        .all<Show>()
    ).results.map((x) => ({ ...showCard(x), overview: "" }));
  const more = t.description ? null : await details(env, "series", t.provider_id).catch(() => null);
  const c = showCard({ ...t, description: more?.description || t.description });
  return {
    ...c,
    genres: JSON.parse(t.genres) as string[],
    runtime: "",
    tagline: "",
    trailerKey: null,
    cast: [],
    similar: [],
    series: {
      show: {
        title: t.title,
        vj: c.cardVj ?? "",
        slug: `studio-${t.n}`,
        thumbnail: t.poster_url || null,
        template: "",
        seasons,
      },
      more: c.cardVj ? await near("vj=? AND provider_id<>?", t.vj, t.provider_id) : [],
      others: await near("vj<>? AND provider_id<>?", t.vj, t.provider_id),
    },
  };
}
type OwnEpisode = { season: number; episode: number; video_url: string; download_url: string };
/** A series added by link in the Studio. */
async function ownShow(env: Env, t: Own): Promise<MediaDetail> {
  const all = (
    await env.DB.prepare(
      "SELECT season,episode,video_url,download_url FROM title_episodes WHERE title_id=? ORDER BY season,episode",
    )
      .bind(t.id)
      .all<OwnEpisode>()
  ).results;
  const seasons = [...new Set(all.map((e) => e.season))].map((season) => {
    const have = new Map(all.filter((e) => e.season === season).map((e) => [e.episode, e])),
      episodes = Math.max(...have.keys()),
      list = (pick: (e: OwnEpisode) => string) =>
        Array.from({ length: episodes }, (_, i) => {
          const e = have.get(i + 1);
          return e ? pick(e) : "";
        });
    return {
      season,
      episodes,
      urls: list((e) => e.video_url),
      ...([...have.values()].some((e) => e.download_url)
        ? { downloads: list((e) => e.download_url || e.video_url) }
        : {}),
    };
  });
  const others = (
    await env.DB.prepare(
      `SELECT * FROM (${OWN_SQL}) WHERE eps>0 AND id<>? ORDER BY year DESC LIMIT 14`,
    )
      .bind(t.id)
      .all<Own>()
  ).results.map((x) => ({ ...ownCard(x), overview: "" }));
  const c = ownCard(t);
  return {
    ...c,
    genres: [t.genre],
    runtime: "",
    tagline: "",
    trailerKey: null,
    cast: [],
    similar: [],
    series: {
      show: {
        title: t.title,
        vj: c.cardVj ?? "",
        slug: `studio-own-${t.n}`,
        thumbnail: t.poster_url || null,
        template: "",
        seasons,
      },
      more: [],
      others,
    },
  };
}
export async function studioDetail(
  id: number,
  kind: "movie" | "tv" = "movie",
): Promise<MediaDetail> {
  const bare = studioEnv(),
    gone = () => new Error("Movie or series is unavailable");
  if (!bare) throw gone();
  const env = await withKeys(bare);
  if (kind === "tv" && id <= -API) return showDetail(env, id);
  if (id <= -API) {
    const t = (await apiShown(env))
      ? await env.DB.prepare(`${API_SQL} AND rowid=?`)
          .bind(-id - API)
          .first<Api>()
      : null;
    if (!t) throw gone();
    const type = await ending(
        env,
        "catalog_items",
        t,
        `movie/${encodeURIComponent(t.provider_id)}`,
      ),
      more = t.description ? null : await details(env, "movies", t.provider_id).catch(() => null),
      c = apiCard({ ...t, description: more?.description || t.description });
    return {
      ...c,
      genres: JSON.parse(t.genres) as string[],
      runtime: runtime(t.minutes ?? more?.minutes ?? null),
      tagline: "",
      trailerKey: null,
      cast: [],
      similar: [],
      streams: type
        ? [
            {
              vj: c.cardVj ?? "",
              href:
                type === "player"
                  ? `${MEDIA}/player/movie/${t.n}`
                  : `${MEDIA}/play/movie/${t.n}.${type}`,
              download: `${MEDIA}/download/movie/${t.n}`,
            },
          ]
        : [],
      streamsTranslated: !!c.cardVj,
    };
  }
  const t = await env.DB.prepare(`${OWN_SQL} AND t.rowid=?`)
    .bind(-id - OWN)
    .first<Own>();
  if (!t) throw gone();
  if (t.eps) return ownShow(env, t);
  const href = t.video_uid ? `${MEDIA}/video/${t.id}` : t.video_url;
  return {
    ...ownCard(t),
    genres: [t.genre],
    runtime: runtime(t.minutes),
    tagline: "",
    trailerKey: null,
    cast: [],
    similar: [],
    streams: href
      ? [{ vj: t.vj ?? "", href, ...(t.download_url ? { download: t.download_url } : {}) }]
      : [],
    streamsTranslated: !!t.vj,
  };
}
