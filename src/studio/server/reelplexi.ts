/** Reelplexi connection. It always identifies itself as this website's own Studio address, never as another website.
 * The key never leaves the server. */
import { catalogKey, playerKey, type Env } from "./env";
import type { Manager } from "./auth";
import { ownKeys, saveKeys, keyedEnv } from "./keys";
import { parseDirectStream } from "./reelplexi-stream";
import type { StreamDiagnostic } from "../playback-report";
import { findLugandaStreams, findNonTranslatedStreams } from "@/lib/freshflix/luganda-movies";
import { hasLocalSeries } from "@/lib/freshflix/luganda-series";
import { audit, fail, getSetting, j, matchKey, now, readJson, setSetting, str } from "./util";

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- provider answers have no fixed shape
type Raw = any;
const s = (v: unknown) =>
  typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "";
const list = (b: any): Raw[] =>
  Array.isArray(b)
    ? b
    : Array.isArray(b?.data)
      ? b.data
      : Array.isArray(b?.movies || b?.series || b?.episodes)
        ? b.movies || b.series || b.episodes
        : Array.isArray(b?.results)
          ? b.results
          : Array.isArray(b?.data?.movies || b?.data?.series || b?.data?.episodes)
            ? b.data.movies || b.data.series || b.data.episodes
            : [];
const one = (b: any): Raw =>
  b?.data && !Array.isArray(b.data) ? b.data : b?.movie || b?.series || b;
export const connected = (env: Env) => !!catalogKey(env);

export function normalize(m: Raw) {
  const id = s(m?.id ?? m?.movie_id ?? m?.series_id),
    title = s(m?.title ?? m?.name ?? m?.original_name);
  if (!id || !title || !/^[\w-]{1,80}$/.test(id)) return null;
  const y = Number(m.year ?? String(m.release_date || m.first_air_date || "").slice(0, 4)),
    mins = Number(m.duration_mins ?? m.runtime ?? m.duration);
  const genres = (
    Array.isArray(m.genres)
      ? m.genres
      : typeof m.genres === "string"
        ? m.genres.split(",")
        : m.genre
          ? [m.genre]
          : []
  )
    .map((g: any) => s(typeof g === "object" ? g?.name : g))
    .filter(Boolean)
    .slice(0, 6);
  const poster = s(m.poster_url || m.poster || m.image);
  return {
    id,
    title: title.slice(0, 160),
    year: y >= 1900 && y <= 2100 ? y : null,
    minutes: mins > 0 && mins < 1000 ? Math.round(mins) : null,
    language: s(m.language ?? m.original_language).slice(0, 40),
    genres,
    vj: s(typeof m.vj === "object" ? m.vj?.name : (m.vj ?? m.vj_name)).slice(0, 80),
    tmdbId: s(m.tmdb_id) || null,
    description: s(m.description ?? m.overview ?? m.synopsis).slice(0, 2000),
    seasons:
      Number(
        Array.isArray(m.seasons)
          ? m.seasons.length
          : (m.number_of_seasons ?? m.total_seasons ?? m.seasons_count ?? m.seasons),
      ) || null,
    poster: /^https:\/\//.test(poster) ? poster.slice(0, 800) : "",
  };
}
const origin = async (env: Env) => await getSetting(env, "studio_origin");
async function callWithStatus(env: Env, path: string, requestOrigin?: string): Promise<{body:any;status:number}> {
  const key = catalogKey(env);
  if (!key)
    throw Object.assign(Error("Reelplexi is not connected yet. An owner adds the key on the API movies page."), {
      status: 503,
    });
  const site = requestOrigin || (await origin(env));
  const res = await fetch(base(env) + path, {
    headers: {
      authorization: `Bearer ${key}`,
      accept: "application/json",
      ...(site ? { origin: site, referer: `${site}/` } : {}),
    },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    // Reelplexi's own words help to see whether the key, the website or the plan is the problem.
    const d = body?.error ?? body?.message ?? body?.detail,
      why = s(typeof d === "object" ? (d?.message ?? d?.code) : d)
        .split(key)
        .join("[key]")
        .slice(0, 160);
    throw Object.assign(
      Error(
        (res.status === 401
          ? "Reelplexi refused the API key. Check that the key was copied fully."
          : res.status === 403
            ? `Reelplexi says this key or plan does not allow it. Check that ${site || "the Studio address"} is the allowed website for this key.`
            : res.status === 429
              ? "The Reelplexi monthly request limit is used up"
              : res.status === 404
                ? "Not found on Reelplexi"
                : `Reelplexi answered ${res.status}`) + (why ? ` (Reelplexi: ${why})` : ""),
      ),
      { status: res.status },
    );
  }
  return {body,status:res.status};
}
async function call(env: Env, path: string, requestOrigin?: string): Promise<any> {
 return (await callWithStatus(env,path,requestOrigin)).body;
}

export type Sync = {
  status: "idle" | "running" | "paused" | "completed" | "error";
  mode: "pages" | "ids";
  page: number;
  nextId: number;
  imported: number;
  total: number | null;
  lastError: string;
  updatedAt: number;
  lockUntil: number;
  lastCheck: number;
};
const blank: Sync = {
  status: "idle",
  mode: "pages",
  page: 1,
  nextId: 0,
  imported: 0,
  total: null,
  lastError: "",
  updatedAt: 0,
  lockUntil: 0,
  lastCheck: 0,
};
const SIZE = 25;
export type Kind = "movies" | "series";
const KEY = { movies: "sync", series: "sync_series" } as const,
  TABLE = { movies: "catalog_items", series: "catalog_series" } as const;
export async function syncState(env: Env, kind: Kind = "movies"): Promise<Sync> {
  try {
    return { ...blank, ...JSON.parse((await getSetting(env, KEY[kind])) || "{}") };
  } catch {
    return blank;
  }
}
const save = (env: Env, kind: Kind, x: Sync) =>
  setSetting(env, KEY[kind], JSON.stringify({ ...x, updatedAt: now() }));
const vjKey = (v: string) =>
  v
    .toLowerCase()
    .replace(/^\s*vj\b/, "")
    .replace(/[^a-z0-9]/g, "");
/** True when his own catalogue has this film by the same VJ. Another VJ's version counts as a different movie. */
export const onSite = (t: { title: string; year: number | null; vj: string }) => {
  const vj = /^non.?translated$/i.test(t.vj) ? "" : vjKey(t.vj);
  return vj
    ? findLugandaStreams(t.title, t.year).some((x) => vjKey(x.vj) === vj)
    : !!findNonTranslatedStreams(t.title, t.year).length;
};
async function store(env: Env, kind: Kind, raws: Raw[]) {
  const items = raws
      .map(normalize)
      .filter((x): x is NonNullable<ReturnType<typeof normalize>> => !!x),
    at = now();
  if (!items.length) return { ids: [] as string[], added: 0 };
  const before = (
    await env.DB.prepare(
      `SELECT provider_id FROM ${TABLE[kind]} WHERE provider_id IN (${items.map(() => "?").join(",")})`,
    )
      .bind(...items.map((i) => i.id))
      .all<{ provider_id: string }>()
  ).results.length;
  await env.DB.batch(
    items.map((i) =>
      kind === "series"
        ? env.DB.prepare(
            `INSERT INTO catalog_series(provider_id,title,year,genres,description,poster_url,vj,seasons,tmdb_id,match_key,on_site,first_seen_at,synced_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)
    ON CONFLICT(provider_id) DO UPDATE SET title=excluded.title,year=COALESCE(excluded.year,year),description=CASE WHEN excluded.description='' THEN description ELSE excluded.description END,poster_url=CASE WHEN excluded.poster_url='' THEN poster_url ELSE excluded.poster_url END,vj=CASE WHEN excluded.vj='' THEN vj ELSE excluded.vj END,seasons=COALESCE(excluded.seasons,seasons),match_key=excluded.match_key,on_site=excluded.on_site,synced_at=excluded.synced_at`,
          ).bind(
            i.id,
            i.title,
            i.year,
            JSON.stringify(i.genres),
            i.description,
            i.poster,
            i.vj,
            i.seasons,
            i.tmdbId,
            matchKey(i.title, i.year),
            hasLocalSeries(i.title) ? 1 : 0,
            at,
            at,
          )
        : env.DB.prepare(
            `INSERT INTO catalog_items(provider_id,title,year,minutes,language,genres,description,poster_url,vj,tmdb_id,match_key,on_site,first_seen_at,synced_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    ON CONFLICT(provider_id) DO UPDATE SET title=excluded.title,year=COALESCE(excluded.year,year),minutes=COALESCE(excluded.minutes,minutes),description=CASE WHEN excluded.description='' THEN description ELSE excluded.description END,poster_url=CASE WHEN excluded.poster_url='' THEN poster_url ELSE excluded.poster_url END,vj=CASE WHEN excluded.vj='' THEN vj ELSE excluded.vj END,match_key=excluded.match_key,on_site=excluded.on_site,synced_at=excluded.synced_at`,
          ).bind(
            i.id,
            i.title,
            i.year,
            i.minutes,
            i.language,
            JSON.stringify(i.genres),
            i.description,
            i.poster,
            i.vj,
            i.tmdbId,
            matchKey(i.title, i.year),
            onSite(i) ? 1 : 0,
            at,
            at,
          ),
    ),
  );
  return { ids: items.map((i) => i.id), added: new Set(items.map((i) => i.id)).size - before };
}
/** One import step: a page of 25 movies, or 10 single movies when the provider's page list breaks. */
export async function syncStep(env: Env, kind: Kind): Promise<Sync> {
  const raw = await getSetting(env, KEY[kind]),
    st = await syncState(env, kind);
  if (st.status !== "running" || st.lockUntil > now()) return st;
  const lock = JSON.stringify({ ...st, lockUntil: now() + 90_000 });
  if (
    !(
      await env.DB.prepare("UPDATE settings SET value=?,updated_at=? WHERE key=? AND value=?")
        .bind(lock, now(), KEY[kind], raw)
        .run()
    ).meta.changes
  )
    return syncState(env, kind);
  let next: Sync = { ...st, lockUntil: 0, lastError: "" };
  try {
    if (st.mode === "ids") {
      let id = st.nextId;
      const got: Raw[] = [];
      let broken = 0;
      for (let n = 0; n < 10 && id >= 1; n++, id--) {
        if (
          await env.DB.prepare(`SELECT 1 FROM ${TABLE[kind]} WHERE provider_id=?`)
            .bind(String(id))
            .first()
        )
          continue;
        try {
          got.push(one(await call(env, `/${kind}/${id}`)));
          broken = 0;
        } catch (e) {
          const status = Number((e as { status?: number }).status);
          if (status === 404) continue;
          // One broken title is skipped; three in a row means Reelplexi itself is down.
          if (status >= 500 && ++broken < 3) continue;
          await store(env, kind, got);
          throw e;
        }
      }
      const r = await store(env, kind, got);
      next = {
        ...next,
        nextId: id,
        imported: st.imported + r.added,
        status: id < 1 ? "completed" : "running",
        lastCheck: now(),
      };
    } else {
      let body: any,
        fault: Error | null = null;
      try {
        body = await call(env, `/${kind}?page=${st.page}&per_page=${SIZE}`);
      } catch (e) {
        fault = e as Error;
        if (st.page === 1 || Number((e as { status?: number }).status) < 500) throw e;
      }
      const p = body?.pagination || body?.meta?.pagination || body?.meta || {},
        records = fault ? [] : list(body);
      const total = Number(p.total ?? p.total_count ?? body?.total) || st.total,
        pages =
          Number(p.total_pages ?? p.last_page ?? body?.total_pages) ||
          (total ? Math.ceil(total / SIZE) : null);
      const r = await store(env, kind, records);
      const repeated =
        st.page > 1 &&
        records.length > 0 &&
        r.added === 0 &&
        !!pages &&
        st.page < pages &&
        st.imported < (total || 0) &&
        st.imported > 0 &&
        st.imported <= SIZE;
      if (fault || repeated || (!records.length && pages && st.page <= pages)) {
        // Movies are listed newest first, so the walk goes on below the lowest number. Series are not in order, and
        // on a second pull the lowest number is already there: then every number is checked, from the highest.
        const seen = await env.DB.prepare(
          `SELECT MIN(CAST(provider_id AS INTEGER)) low,MAX(CAST(provider_id AS INTEGER)) high FROM ${TABLE[kind]}`,
        ).first<{ low: number; high: number }>();
        const low = Number(seen?.low) || 0,
          from = kind === "series" || low < 2 ? Number(seen?.high) || 0 : low;
        if (from < 2) throw fault || Error("Reelplexi returned no movies for this page");
        next = { ...next, mode: "ids", nextId: from - 1, total };
      } else
        next = {
          ...next,
          page: st.page + 1,
          total,
          imported: st.imported + r.added,
          lastCheck: now(),
          status: (pages ? st.page >= pages : records.length < SIZE) ? "completed" : "running",
        };
    }
  } catch (e) {
    const status = Number((e as { status?: number }).status);
    next = {
      ...st,
      lockUntil: 0,
      status: status >= 500 || !status ? "paused" : "error",
      lastError: String((e as Error).message).slice(0, 300),
    };
  }
  const latest = await syncState(env, kind);
  if (latest.status !== "running") {
    await save(env, kind, { ...latest, lockUntil: 0 });
    return latest;
  }
  await save(env, kind, next);
  return next;
}
/** Keeps the imports moving: called while an admin has the Studio open and by visits to the website. A lock prevents double work. */
export async function advance(env: Env) {
  if (!connected(env)) return;
  // About 20 seconds of work per visit: Cloudflare ends background work after 30.
  const until = now() + 20_000;
  for (const kind of ["movies", "series"] as const) {
    const st = await syncState(env, kind);
    if (st.status === "running") {
      while (now() < until) {
        if ((await syncState(env, kind)).lockUntil > now()) break;
        if ((await syncStep(env, kind)).status !== "running") break;
      }
      continue;
    }
    // Stopped by a problem at Reelplexi or with the key: try again after 15 minutes. "Pause" in the Studio stays paused.
    if (["paused", "error"].includes(st.status) && st.lastError) {
      if (now() - st.updatedAt > 15 * 60_000)
        await save(env, kind, { ...st, status: "running", lastError: "" });
      continue;
    }
    // Afterwards: look for new titles every 6 hours (one or two requests).
    if (st.status === "completed" && now() - st.lastCheck > 6 * 3600_000) {
      let added = 0,
        lastError = "";
      try {
        for (const page of [1, 2]) {
          const r = await store(
            env,
            kind,
            list(await call(env, `/${kind}?page=${page}&per_page=${SIZE}`)),
          );
          added += r.added;
          if (!r.added) break;
        }
      } catch (e) {
        lastError = String((e as Error).message).slice(0, 300);
      }
      await save(env, kind, {
        ...st,
        imported: st.imported + added,
        lastCheck: now(),
        lastError,
      });
    }
  }
}

/** The parts of Reelplexi that play or download one title. `path` is "movie/12" or "tv/34/1/2" (series, season, episode). */
type Link = { url: string; hls: boolean; diagnostic?: StreamDiagnostic } | { error: string };
/** The movie list has no descriptions; they are read when a title is first opened, then kept. */
export async function details(env: Env, kind: Kind, id: string) {
  const m = normalize(one(await call(env, `/${kind}/${encodeURIComponent(id)}`)));
  if (m) await store(env, kind, [{ ...m, poster_url: m.poster, tmdb_id: m.tmdbId }]);
  return m;
}
async function mediaLink(env: Env, path: string, what: "stream" | "download", requestOrigin?: string): Promise<Link> {
  try {
    const {body,status} = await callWithStatus(env, `/${what}/${path}`, requestOrigin);
    if (what === "stream") {
      const link = parseDirectStream(body, catalogKey(env), !!requestOrigin);
      if (requestOrigin && "url" in link) return { ...link, diagnostic: { ...link.diagnostic, recordId: path.replace(/^movie\//,""), providerOrigin: requestOrigin, providerStatus: status, keyEnvironment: catalogKey(env).startsWith("sk_live_")?"live":catalogKey(env).startsWith("sk_sandbox_")?"sandbox":"unknown" } };
      return link;
    }
    const b = one(body), url = s(b?.download_url || b?.downloadUrl || b?.url);
    if (!/^https:\/\//i.test(url)) return { error: `Reelplexi returned no ${what} link` };
    if (url.includes(catalogKey(env)) || /[?&](?:api_key|key)=/i.test(url))
      return { error: "The link contained the API key, so it was refused" };
    // Reelplexi sends whole video files (MP4 or MKV) through its own protected address, which only opens for
    // a viewer's browser on this website. A playlist is the exception and says so.
    return { url, hls: b.hls === true || /\.m3u8(?:\?|$)/i.test(url) || /mpegurl|\bhls\b/i.test([b.type, b.format, b.mime_type, b.content_type].map(s).join(" ")) };
  } catch (e) {
    const status = (e as { status?: number })?.status;
    const message = (e as Error).message;
    return { error: what === "stream" ? "Direct stream API" + (status ? " HTTP " + status : "") + ": " + message : message };
  }
}
/** Links are signed and last about an hour, so they are asked for when someone presses play and reused for 20 minutes. */
const recent = new Map<string, { at: number; link: Link }>();
export async function freshLink(env: Env, path: string, what: "stream" | "download") {
  const k = `${what}/${path}`,
    hit = recent.get(k);
  if (hit && now() - hit.at < 20 * 60_000) return hit.link;
  const link = await mediaLink(env, path, what);
  if ("url" in link) {
    if (recent.size > 500) recent.clear();
    recent.set(k, { at: now(), link });
  }
  return link;
}

export type Episode = { season: number; episode: number; title: string };
/** Every season and episode of a series: read from Reelplexi when first opened, then kept and refreshed once a day. */
export async function episodes(
  env: Env,
  t: { provider_id: string; seasons: number | null; episodes_at: number },
): Promise<Episode[]> {
  const saved = async () =>
    (
      await env.DB.prepare(
        "SELECT season,episode,title FROM catalog_episodes WHERE series_id=? ORDER BY season,episode",
      )
        .bind(t.provider_id)
        .all<Episode>()
    ).results;
  if (now() - t.episodes_at < 24 * 3600_000) return saved();
  const id = encodeURIComponent(t.provider_id),
    found = new Map<string, Episode>();
  const add = (rows: Raw[], season: number) => {
    for (const m of rows) {
      const e = Number(m?.episode_number ?? m?.episode ?? m?.number),
        n = Number(m?.season_number ?? season);
      if (e > 0 && e < 2000 && n > 0 && n < 100)
        found.set(`${n}/${e}`, {
          season: n,
          episode: e,
          title: s(m.title ?? m.name).slice(0, 160),
        });
    }
  };
  try {
    const info = one(await call(env, `/series/${id}`));
    const numbers: number[] = Array.isArray(info?.seasons)
      ? info.seasons
          .map((x: Raw) => Number(x?.season_number ?? x?.number ?? x))
          .filter((n: number) => n > 0 && n < 100)
      : Array.from(
          { length: Math.min(40, normalize(info)?.seasons || t.seasons || 1) },
          (_, i) => i + 1,
        );
    for (let i = 0; i < numbers.length; i += 5)
      await Promise.all(
        numbers.slice(i, i + 5).map(async (n) => {
          try {
            add(list(await call(env, `/series/${id}/seasons/${n}/episodes`)), n);
          } catch (e) {
            if ((e as { status?: number }).status !== 404) throw e;
          }
        }),
      );
  } catch (e) {
    const old = await saved();
    if (old.length) return old;
    throw e;
  }
  if (!found.size) return saved();
  const rows = [...found.values()];
  await env.DB.batch([
    env.DB.prepare("DELETE FROM catalog_episodes WHERE series_id=?").bind(t.provider_id),
    env.DB.prepare(
      "INSERT INTO catalog_episodes(series_id,season,episode,title) SELECT ?1,json_extract(value,'$.season'),json_extract(value,'$.episode'),json_extract(value,'$.title') FROM json_each(?2)",
    ).bind(t.provider_id, JSON.stringify(rows)),
    env.DB.prepare("UPDATE catalog_series SET episodes_at=? WHERE provider_id=?").bind(
      now(),
      t.provider_id,
    ),
  ]);
  return saved();
}

const base = (env: Env) =>
  (env.CATALOG_API_BASE || "https://api.reelplexi.com/v1").replace(/\/$/, "");
/** Reelplexi's hosted player (their "SeekStream ArtPlayer") for "movie/12" or "tv/34/1/2". It plays their MKV files too.
 * Their videos only open inside a viewer's browser: servers are refused, so nothing here ever fetches a video. */
export function hostedPlayer(env: Env, path: string) {
  const key = playerKey(env);
  return key ? `${base(env)}/embed/${path}?key=${encodeURIComponent(key)}&autoplay=1` : "";
}
function studioPlayer(env: Env, path: string) {
  const url = hostedPlayer(env, path);
  return url
    ? { url }
    : { error: "Reelplexi's own player needs a player key. Add it on the API movies page." };
}
/** "Test connection": tries every part of Reelplexi the website needs and says which ones work. */
async function testAll(env: Env) {
  const checks: { name: string; ok: boolean; note: string }[] = [];
  const check = async (name: string, run: () => Promise<string>) => {
    try {
      checks.push({ name, ok: true, note: await run() });
    } catch (e) {
      checks.push({ name, ok: false, note: (e as Error).message });
    }
  };
  const link = async (path: string, what: "stream" | "download") => {
    const l = await mediaLink(env, path, what);
    if ("error" in l) throw Error(l.error);
    return "Link received. Press Play or Download on a title to see it open.";
  };
  let movie = "",
    show = "";
  await check("Movies", async () => {
    const m = normalize(list(await call(env, "/movies?page=1&per_page=1"))[0]);
    if (!m) throw Error("Reelplexi returned no movies");
    movie = m.id;
    return m.title;
  });
  await check("Series", async () => {
    const m = normalize(list(await call(env, "/series?page=1&per_page=1"))[0]);
    if (!m) throw Error("Reelplexi returned no series");
    show = m.id;
    return m.title;
  });
  const player = async (path: string) => {
    const grant = studioPlayer(env, path);
    if ("error" in grant) throw Error(grant.error);
    return "Provider player address available. Open a title to verify actual playback.";
  };
  if (movie) {
    await check("Movie direct stream", () => link(`movie/${movie}`, "stream"));
    await check("Movie player", () => player(`movie/${movie}`));
    await check("Movie download", () => link(`movie/${movie}`, "download"));
  }
  if (show) {
    let first = "";
    await check("Episodes", async () => {
      const e = list(await call(env, `/series/${show}/seasons/1/episodes`));
      const n = Number(e[0]?.episode_number ?? e[0]?.episode ?? e[0]?.number);
      if (!(n > 0)) throw Error("No episodes in season 1 of the first series");
      first = `tv/${show}/1/${n}`;
      return `${e.length} in season 1`;
    });
    if (first) {
      await check("Episode direct stream", () => link(first, "stream"));
      await check("Episode player", () => player(first));
      await check("Episode download", () => link(first, "download"));
    }
  }
  return checks;
}
/** Play and download checks inside the Studio. Works for hidden titles too, and gives Reelplexi's own reason when it refuses. */
export async function adminMedia(env: Env, r: Request): Promise<Response> {
  const q = new URL(r.url).searchParams,
    series = q.get("series");
  if (series) {
    const t = await env.DB.prepare(
      "SELECT provider_id,seasons,episodes_at FROM catalog_series WHERE provider_id=?",
    )
      .bind(series)
      .first<{ provider_id: string; seasons: number | null; episodes_at: number }>();
    if (!t) return fail("Series not found", 404);
    try {
      return j({ episodes: await episodes(env, t) });
    } catch (e) {
      return fail((e as Error).message, 502);
    }
  }
  const path = q.get("path") || "",
    what = q.get("what") === "download" ? "download" : "stream";
  if (!/^(movie\/[\w-]{1,80}|tv\/[\w-]{1,80}\/\d{1,3}\/\d{1,4})$/.test(path))
    return fail("Not found", 404);
  if (q.get("what") === "player") {
    const grant = studioPlayer(env, path);
    return "error" in grant
      ? fail(grant.error, 502)
      : j({ player: grant.url }, 200, { "Cache-Control": "no-store" });
  }
  // Never reuse a signed provider link during an administrator's retry.
  const link = await mediaLink(env, path, what, new URL(r.url).origin);
  return "error" in link ? fail(link.error, 502) : j(link, 200, { "Cache-Control": "no-store" });
}
/** Customers see API titles only with the client's own key and his own switch. */
export const apiPublic = async (env: Env) =>
  !!env.OWN_KEY && (await getSetting(env, "api_public")) === "1";
export type OldMode = "copies" | "all" | "none";
const OLD: Record<string, string> = {
  copies: "API first, old copies of the same movie step out",
  all: "Only API and Studio movies",
  none: "Old movies stay, API adds only new ones",
};
/** What happens to the website's older movies while API movies are shown. */
export const oldMode = async (env: Env): Promise<OldMode> => {
  const m = await getSetting(env, "api_old");
  return m === "all" || m === "none" ? m : "copies";
};
async function ownState(env: Env) {
  const k = await ownKeys(env);
  return k
    ? { at: k.at, by: k.by, end: k.main.slice(-4), player: !!k.player }
    : null;
}
/** Tries the new key against Reelplexi first. Only a key that works is saved; then everything is pulled with it. */
async function connect(env: Env, r: Request, me: Manager, main: string, player: string) {
  if (!env.STUDIO_SECRET) return fail("This Studio cannot store keys yet.", 503);
  if (!/^[\w.-]{12,200}$/.test(main)) return fail("Paste the whole Reelplexi key, without spaces.");
  if (player && !/^[\w.-]{12,200}$/.test(player))
    return fail("Paste the whole player key, without spaces, or leave it empty.");
  if (player === main)
    return fail("The player key must be a second key. The main key would be visible to visitors.");
  const site = new URL(r.url).origin,
    next = keyedEnv(env, { main, player });
  try {
    await call(next, "/movies?page=1&per_page=1", site);
  } catch (e) {
    return fail(`Not saved. ${(e as Error).message}`, 409);
  }
  await saveKeys(env, { main, player, at: now(), by: me.email });
  await setSetting(env, "studio_origin", site);
  await setSetting(env, "api_public", "0");
  recent.clear();
  for (const kind of ["movies", "series"] as const) {
    const have = await env.DB.prepare(`SELECT COUNT(*) n FROM ${TABLE[kind]}`).first<{
      n: number;
    }>();
    await save(env, kind, { ...blank, status: "running", imported: Number(have?.n) || 0 });
  }
  await audit(env, me.email, "connected_api", "setting", "reelplexi");
  return j({ ok: true });
}
export async function apiMovies(env: Env, r: Request, me: Manager): Promise<Response> {
  if (r.method === "GET") {
    const q = new URL(r.url).searchParams,
      page = Math.max(1, Math.min(2000, Number(q.get("page")) || 1)),
      term = (q.get("q") || "").trim().slice(0, 80),
      like = `%${term.replace(/[\\%_]/g, (m) => "\\" + m)}%`;
    const kind: Kind = q.get("kind") === "series" ? "series" : "movies";
    const where = term ? "WHERE title LIKE ? ESCAPE '\\' OR vj LIKE ? ESCAPE '\\'" : "",
      args = term ? [like, like] : [];
    const [rows, n] = await env.DB.batch([
      env.DB.prepare(
        `SELECT provider_id AS id,title,year,vj,poster_url,hidden,on_site FROM ${TABLE[kind]} ${where} ORDER BY year DESC, first_seen_at DESC, provider_id DESC LIMIT 48 OFFSET ?`,
      ).bind(...args, (page - 1) * 48),
      env.DB.prepare(`SELECT COUNT(*) n FROM ${TABLE[kind]} ${where}`).bind(...args),
    ]);
    return j({
      connected: connected(env),
      own: await ownState(env),
      canSave: !!env.STUDIO_SECRET,
      site: new URL(r.url).origin,
      shown: await apiPublic(env),
      old: await oldMode(env),
      sync: await syncState(env),
      seriesSync: await syncState(env, "series"),
      movies: rows!.results,
      found: Number((n!.results[0] as { n: number })?.n) || 0,
      page,
    });
  }
  const b = await readJson(r),
    action = str(b, "action", 20);
  if (action === "hide" || action === "show") {
    await env.DB.prepare(
      `UPDATE ${TABLE[b["kind"] === "series" ? "series" : "movies"]} SET hidden=? WHERE provider_id=?`,
    )
      .bind(action === "hide" ? 1 : 0, str(b, "id", 80))
      .run();
    return j({ ok: true });
  }
  if (me.role !== "owner") return fail("Only an owner can change the API connection.", 403);
  if (action === "old") {
    const mode = str(b, "mode", 10);
    if (!["copies", "all", "none"].includes(mode)) return fail("Unknown choice");
    await setSetting(env, "api_old", mode);
    await audit(env, me.email, "changed_api_order", "setting", "api_old", OLD[mode]);
    return j({ ok: true });
  }
  if (action === "connect") return connect(env, r, me, str(b, "key", 300), str(b, "player", 300));
  if (action === "disconnect") {
    await setSetting(env, "api_public", "0");
    await saveKeys(env, null);
    await audit(env, me.email, "disconnected_api", "setting", "reelplexi");
    return j({ ok: true });
  }
  if (action === "public") {
    if (b["on"] === true) {
      if (!env.OWN_KEY) return fail("Add your own Reelplexi key first.", 409);
      const all = await Promise.all([syncState(env), syncState(env, "series")]);
      if (all.some((x) => x.status !== "completed"))
        return fail("Wait until all movies and series are pulled, then switch it on.", 409);
    }
    await setSetting(env, "api_public", b["on"] === true ? "1" : "0");
    await audit(
      env,
      me.email,
      b["on"] === true ? "api_movies_shown" : "api_movies_hidden",
      "setting",
      "api_public",
    );
    return j({ ok: true });
  }
  // Reelplexi checks the website address of each key: this is always the Studio's own real address.
  await setSetting(env, "studio_origin", new URL(r.url).origin);
  if (!connected(env))
    return fail("Reelplexi is not connected yet. An owner adds the key on the API movies page.", 503);
  if (action === "test") return j({ checks: await testAll(env) });
  if (action === "start" || action === "pause") {
    for (const kind of ["movies", "series"] as const) {
      const st = await syncState(env, kind);
      if (action === "pause" && st.status === "running")
        await save(env, kind, { ...st, status: "paused", lastError: "", lockUntil: 0 });
      if (action === "start" && st.status !== "completed")
        await save(env, kind, { ...st, status: "running", lastError: "", lockUntil: 0 });
    }
    if (action === "start") await syncStep(env, "movies");
    return j({ sync: await syncState(env), seriesSync: await syncState(env, "series") });
  }
  return fail("Unknown action");
}
