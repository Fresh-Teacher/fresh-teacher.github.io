/** Visitor traffic for the website. No IP address, name or cookie is stored: a visitor is a one-way code that changes every day. */
import { later, type Env } from "./env";
import { advance } from "./reelplexi";
import { fail, getSetting, j, now, setSetting, sha } from "./util";

const TYPES = new Set(["view", "play", "fail", "link", "download"]);
export const DAY = 86400_000,
  KEEP_DAYS = 90;
/** Days follow Uganda time (UTC+3). */
export const dayOf = (at: number) => new Date(at + 3 * 3600_000).toISOString().slice(0, 10);
export const siteOrigins = (env: Env, r: Request) => [
  new URL(r.url).origin,
  ...(env.SITE_ORIGINS || "")
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean),
];
const clean = (v: unknown, max: number) =>
  String(v ?? "")
    .replace(/[\u0000-\u001f\u007f<>]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);

export async function collect(env: Env, r: Request): Promise<Response> {
  const o = r.headers.get("origin") || "";
  if (!siteOrigins(env, r).includes(o)) return fail("Origin not allowed", 403);
  const cors = { "Access-Control-Allow-Origin": o, Vary: "Origin" },
    ip = r.headers.get("cf-connecting-ip") || "local",
    ua = r.headers.get("user-agent") || "";
  const done = () => new Response(null, { status: 204, headers: cors });
  if (/bot|crawl|spider|slurp|preview|lighthouse|headlesschrome\/.*lighthouse/i.test(ua))
    return done();
  if (env.EVENT_LIMIT && !(await env.EVENT_LIMIT.limit({ key: ip })).success)
    return new Response(null, { status: 429, headers: cors });
  if (Number(r.headers.get("content-length") || 0) > 4096) return fail("Too large", 413);
  let b: Record<string, unknown>;
  try {
    const t = await r.text();
    if (t.length > 4096) return fail("Too large", 413);
    b = JSON.parse(t);
  } catch {
    return fail("Invalid event");
  }
  const type = String(b?.["type"]);
  if (!TYPES.has(type)) return fail("Invalid event");
  let salt = await getSetting(env, "visitor_salt");
  if (!salt) {
    await env.DB.prepare(
      "INSERT OR IGNORE INTO settings(key,value,updated_at) VALUES('visitor_salt',?,?)",
    )
      .bind(crypto.randomUUID() + crypto.randomUUID(), now())
      .run();
    salt = await getSetting(env, "visitor_salt");
  }
  const at = now(),
    day = dayOf(at),
    visitor = (await sha(`${salt}|${day}|${ip}|${ua}`)).slice(0, 22);
  let referrer = "";
  try {
    const h = new URL(String(b["referrer"] || "")).hostname;
    if (h && !siteOrigins(env, r).some((x) => new URL(x).hostname === h))
      referrer = h.slice(0, 100);
  } catch {
    /* direct visit */
  }
  const device = /ipad|tablet/i.test(ua)
    ? "Tablet"
    : /mobi|android|iphone/i.test(ua)
      ? "Phone"
      : "Computer";
  await env.DB.prepare(
    "INSERT INTO events(at,day,type,path,movie,target,country,device,referrer,visitor) VALUES(?,?,?,?,?,?,?,?,?,?)",
  )
    .bind(
      at,
      day,
      type,
      clean(b["path"], 200).split(/[?#]/)[0],
      clean(b["movie"], 160),
      clean(b["target"], 200),
      (
        r.headers.get("cf-ipcountry") ||
        (r as { cf?: { country?: string } }).cf?.country ||
        ""
      ).slice(0, 2),
      device,
      referrer,
      visitor,
    )
    .run();
  if (type === "view")
    later(
      r,
      tidy(env).then(() => advance(env)),
    );
  return done();
}
export async function report(env: Env, r: Request): Promise<Response> {
  const days = [1, 7, 30, 90].includes(Number(new URL(r.url).searchParams.get("days")))
    ? Number(new URL(r.url).searchParams.get("days"))
    : 7;
  const from = dayOf(now() - (days - 1) * DAY),
    q = (sql: string) => env.DB.prepare(sql).bind(from);
  const [daily, movies, links, countries, devices, referrers, pages, fails] = await env.DB.batch([
    q(
      "SELECT day,SUM(type='view') views,COUNT(DISTINCT visitor) visitors,SUM(type='play') plays,SUM(type IN ('link','download')) links FROM events WHERE day>=? GROUP BY day",
    ),
    q(
      "SELECT movie,SUM(type='play') plays,COUNT(DISTINCT visitor) people,SUM(type IN ('link','download')) links FROM events WHERE day>=? AND movie<>'' AND type IN ('play','link','download') GROUP BY movie ORDER BY plays DESC, links DESC LIMIT 20",
    ),
    q(
      "SELECT target,movie,type,COUNT(*) clicks,COUNT(DISTINCT visitor) people FROM events WHERE day>=? AND type IN ('link','download') GROUP BY target,movie,type ORDER BY clicks DESC LIMIT 25",
    ),
    q(
      "SELECT country,COUNT(DISTINCT day||visitor) visitors FROM events WHERE day>=? GROUP BY country ORDER BY visitors DESC LIMIT 12",
    ),
    q(
      "SELECT device,COUNT(DISTINCT day||visitor) visitors FROM events WHERE day>=? GROUP BY device ORDER BY visitors DESC",
    ),
    q(
      "SELECT referrer,COUNT(DISTINCT day||visitor) visitors FROM events WHERE day>=? AND referrer<>'' GROUP BY referrer ORDER BY visitors DESC LIMIT 10",
    ),
    q(
      "SELECT path,COUNT(*) views FROM events WHERE day>=? AND type='view' GROUP BY path ORDER BY views DESC LIMIT 12",
    ),
    q(
      "SELECT movie,COUNT(*) fails,MAX(at) last FROM events WHERE day>=? AND type='fail' GROUP BY movie ORDER BY fails DESC LIMIT 15",
    ),
  ]);
  const by = new Map((daily!.results as { day: string }[]).map((d) => [d.day, d]));
  const series = Array.from({ length: days }, (_, i) => {
    const d = dayOf(now() - (days - 1 - i) * DAY);
    return by.get(d) || { day: d, views: 0, visitors: 0, plays: 0, links: 0 };
  });
  const last = await env.DB.prepare("SELECT MAX(at) at FROM events").first<{ at: number | null }>();
  return j({
    days,
    series,
    movies: movies!.results,
    links: links!.results,
    countries: countries!.results,
    devices: devices!.results,
    referrers: referrers!.results,
    pages: pages!.results,
    fails: fails!.results,
    lastEventAt: last?.at || null,
  });
}
export async function tidy(env: Env) {
  const today = dayOf(now());
  if ((await getSetting(env, "tidied")) === today) return;
  await env.DB.batch([
    env.DB.prepare("DELETE FROM events WHERE at<?").bind(now() - KEEP_DAYS * DAY),
    env.DB.prepare("DELETE FROM rate_limits WHERE reset_at<?").bind(now()),
  ]);
  await setSetting(env, "tidied", today);
}
