import { later, studioEnv, type Env } from "./env";
import { currentManager, publicAuth, team } from "./auth";
import { poster, publish, servePoster, serveVideo, titles, upload, vjs } from "./movies";
import { adminMedia, advance, apiMovies, apiPublic, connected, syncState } from "./reelplexi";
import { frontPage, siteChanges } from "./his";
import { withKeys } from "./keys";
import { links } from "./links";
import { apiMedia } from "./public-movies";
import { collect, dayOf, report, siteOrigins, tidy } from "./traffic";
import { crossSite, fail, getSetting, int, j, now, readJson, setSetting } from "./util";

/** What the website reads: only movies that were published in the Studio. */
async function publicApi(env: Env, r: Request, url: URL): Promise<Response | null> {
  const p = url.pathname;
  if (p === "/api/public/studio/tick" && r.method === "POST") {
    await tidy(env);
    await advance(env);
    return j({ ok: true });
  }
  if (p === "/api/public/studio/event" && r.method === "POST") return collect(env, r);
  if (
    p.startsWith("/api/public/studio/media/posters/") &&
    (r.method === "GET" || r.method === "HEAD")
  )
    return servePoster(env, p.slice("/api/public/studio/media/posters/".length));
  const video = /^\/api\/public\/studio\/video\/([0-9a-f-]{36})$/i.exec(p);
  if (video && (r.method === "GET" || r.method === "HEAD")) {
    const t = await env.DB.prepare(
      "SELECT video_uid FROM titles WHERE id=? AND status='published' AND video_uid<>''",
    )
      .bind(video[1])
      .first<{ video_uid: string }>();
    return t
      ? serveVideo(env, r, t.video_uid.slice(3), true)
      : new Response("Not found", { status: 404 });
  }
  if (!p.startsWith("/api/public/studio/")) return null;
  const media = await apiMedia(env, r, p);
  if (media) return media;
  const o = r.headers.get("origin") || "",
    ok = siteOrigins(env, r).includes(o),
    cors: Record<string, string> = ok
      ? { "Access-Control-Allow-Origin": o, Vary: "Origin" }
      : { Vary: "Origin" };
  if (r.method === "OPTIONS")
    return new Response(null, {
      status: 204,
      headers: {
        ...cors,
        "Access-Control-Allow-Methods": "GET",
        "Access-Control-Max-Age": "86400",
      },
    });
  if (r.method !== "GET") return fail("Not found", 404);
  if (p === "/api/public/studio/movies") {
    const own = (
      await env.DB.prepare(
        "SELECT t.id,t.title,t.kind,t.genre,t.synopsis,t.year,t.minutes,t.rating,t.language,t.poster_url,t.featured,t.video_uid,t.video_url,t.published_at,v.name AS vj FROM titles t LEFT JOIN vjs v ON v.id=t.vj_id WHERE t.status='published' AND (t.video_uid<>'' OR t.video_url<>'') ORDER BY t.published_at DESC LIMIT 1000",
      ).all<Record<string, unknown>>()
    ).results.map(({ video_uid, video_url, ...t }) => ({
      ...t,
      poster_url: t["poster_url"] ? new URL(String(t["poster_url"]), url.origin).href : "",
      video: video_uid ? `${url.origin}/api/public/studio/video/${t["id"]}` : video_url,
    }));
    return j({ movies: own }, 200, { ...cors, "Cache-Control": "public, max-age=60" });
  }
  return fail("Not found", 404);
}

async function overview(env: Env, r: Request): Promise<Response> {
  later(
    r,
    tidy(env).then(() => advance(env)),
  );
  const today = dayOf(now());
  const [own, api, traffic, log, series, fails, empty, changed] = await env.DB.batch([
    env.DB.prepare(
      "SELECT COUNT(*) total,COALESCE(SUM(status='published'),0) published,COALESCE(SUM(file_bytes),0) bytes FROM titles",
    ),
    env.DB.prepare("SELECT COUNT(*) total,COALESCE(SUM(hidden),0) hidden FROM catalog_items"),
    env.DB.prepare(
      "SELECT COUNT(DISTINCT visitor) visitors,COALESCE(SUM(type='view'),0) views,COALESCE(SUM(type='play'),0) plays,COALESCE(SUM(type IN ('link','download')),0) links,COALESCE(SUM(type='fail'),0) fails FROM events WHERE day=?",
    ).bind(today),
    env.DB.prepare(
      "SELECT actor,action,detail,created_at FROM audit_logs ORDER BY created_at DESC LIMIT 8",
    ),
    env.DB.prepare("SELECT COUNT(*) n FROM catalog_series"),
    env.DB.prepare(
      "SELECT movie,COUNT(*) n FROM events WHERE type='fail' AND movie<>'' AND at>? GROUP BY movie ORDER BY n DESC LIMIT 5",
    ).bind(now() - 7 * 86400_000),
    env.DB.prepare(
      "SELECT COALESCE(SUM(status='draft'),0) drafts,COALESCE(SUM(poster_url=''),0) covers FROM titles",
    ),
    env.DB.prepare("SELECT COALESCE(SUM(hidden),0) hidden,COUNT(*) total FROM site_changes"),
  ]);
  let existing = null;
  try {
    existing = JSON.parse((await getSetting(env, "existing")) || "null");
  } catch {
    /* not counted yet */
  }
  return j({
    own: own!.results[0],
    api: {
      ...(api!.results[0] as object),
      series: Number((series!.results[0] as { n: number }).n),
      connected: connected(env),
      shown: await apiPublic(env),
      own: !!env.OWN_KEY,
      sync: await syncState(env),
    },
    today: traffic!.results[0],
    existing,
    activity: log!.results,
    attention: { fails: fails!.results, ...(empty!.results[0] as object) },
    changes: changed!.results[0],
  });
}

async function history(env: Env, url: URL): Promise<Response> {
  const page = Math.max(1, Math.min(1000, Number(url.searchParams.get("page")) || 1));
  const rows = (
    await env.DB.prepare(
      "SELECT actor,action,detail,created_at FROM audit_logs ORDER BY created_at DESC LIMIT 51 OFFSET ?",
    )
      .bind((page - 1) * 50)
      .all()
  ).results;
  return j({ rows: rows.slice(0, 50), more: rows.length > 50, page });
}

/** Every Studio address, inside the website's own app. */
export async function handleStudio(r: Request): Promise<Response> {
  const bare = studioEnv(r);
  if (!bare) return fail("The Studio is not connected on this address.", 503);
  const url = new URL(r.url),
    p = url.pathname;
  try {
    const env = await withKeys(bare);
    const open = await publicApi(env, r, url);
    if (open) return open;
    const auth = await publicAuth(env, r, p);
    if (auth) return auth;
    if (!p.startsWith("/api/studio/")) return fail("Not found", 404);
    if (r.method !== "GET" && r.method !== "HEAD" && crossSite(r))
      return fail("Invalid request origin", 403);
    const me = await currentManager(env, r);
    if (!me) return fail("Studio sign-in required.", 401);
    const route = p.slice(12);
    if (route === "overview") return overview(env, r);
    if (route === "titles") return titles(env, r, me);
    if (route === "links") return links(env, r, me);
    if (route === "site") return siteChanges(env, r, me);
    if (route === "front") return frontPage(env, r, me);
    if (route === "history" && r.method === "GET") return history(env, url);
    if (route === "publish" && r.method === "POST") return publish(env, r, me);
    if (route === "upload") return upload(env, r, me);
    if (route === "poster" && r.method === "POST") return poster(env, r, me);
    if (route === "vjs") return vjs(env, r, me);
    if (route === "api-media" && r.method === "GET") return adminMedia(env, r);
    if (route === "api-movies") return apiMovies(env, r, me);
    if (route === "traffic") return report(env, r);
    if (route === "team") return team(env, r, me);
    if (route === "preview" && (r.method === "GET" || r.method === "HEAD")) {
      const t = await env.DB.prepare("SELECT video_uid FROM titles WHERE id=?")
        .bind(url.searchParams.get("id") || "")
        .first<{ video_uid: string }>();
      return t?.video_uid.startsWith("r2:")
        ? serveVideo(env, r, t.video_uid.slice(3), false)
        : fail("No video yet", 404);
    }
    // The count of movies already on his website. The browser reads his public list; this only remembers the totals.
    if (route === "existing" && r.method === "POST") {
      const b = await readJson(r, 4096),
        n = (k: string) => int(b, k, 0, 0, 1_000_000);
      await setSetting(
        env,
        "existing",
        JSON.stringify({
          movies: n("movies"),
          nonTranslated: n("nonTranslated"),
          series: n("series"),
          episodes: n("episodes"),
          at: now(),
        }),
      );
      return j({ ok: true });
    }
    return fail("Not found", 404);
  } catch (e) {
    console.error(
      JSON.stringify({
        event: "request_failed",
        path: p,
        error: e instanceof Error ? e.message : String(e),
      }),
    );
    return fail("Something went wrong. Please try again.", 500);
  }
}
