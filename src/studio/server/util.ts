import type { Env } from "./env";
export const now = () => Date.now();
export const j = (data: unknown, status = 200, headers: Record<string, string> = {}) =>
  Response.json(data, {
    status,
    headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", ...headers },
  });
export const fail = (message: string, status = 400) => j({ error: message }, status);
export const slug = (v: string) =>
  v
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 65) || "untitled";
export const matchKey = (title: string, year: unknown) =>
  title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim() +
  "|" +
  (Number(year) || "");
/** A full https address, or nothing. Plain http would be blocked on the secure website. */
export const weblink = (v: unknown) => {
  const t = typeof v === "string" ? v.trim() : "";
  if (!t || t.length > 2000) return "";
  try {
    const u = new URL(t);
    return u.protocol === "https:" && !u.username && !u.password ? t : "";
  } catch {
    return "";
  }
};
export type Body = Record<string, unknown>;
export const str = (o: Body, k: string, max = 500) =>
  String(o[k] ?? "")
    .trim()
    .slice(0, max);
export const bool = (o: Body, k: string) => o[k] === true || o[k] === 1;
export const int = (o: Body, k: string, def = 0, min = 0, max = 9999) => {
  const n = Number(o[k]);
  return Number.isFinite(n) ? Math.max(min, Math.min(max, Math.floor(n))) : def;
};
/** Reads at most `max` bytes of JSON, whatever size the sender claims. */
export async function readJson(request: Request, max = 300_000): Promise<Body> {
  if (!request.body) throw Error("Missing request body");
  const reader = request.body.getReader(),
    decoder = new TextDecoder();
  let size = 0,
    raw = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if ((size += value.byteLength) > max) {
      await reader.cancel();
      throw Error("Request is too large");
    }
    raw += decoder.decode(value, { stream: true });
  }
  const body = JSON.parse(raw + decoder.decode());
  if (!body || typeof body !== "object" || Array.isArray(body)) throw Error("Invalid request body");
  return body as Body;
}
export const audit = (
  env: Env,
  actor: string,
  action: string,
  type: string,
  id: string,
  detail = "",
) =>
  env.DB.prepare(
    "INSERT INTO audit_logs(id,actor,action,entity_type,entity_id,detail,created_at) VALUES(?,?,?,?,?,?,?)",
  )
    .bind(crypto.randomUUID(), actor, action, type, id, detail.slice(0, 1000), now())
    .run();
export async function getSetting(env: Env, key: string) {
  return (
    (
      await env.DB.prepare("SELECT value FROM settings WHERE key=?")
        .bind(key)
        .first<{ value: string }>()
    )?.value ?? ""
  );
}
export const setSetting = (env: Env, key: string, value: string) =>
  env.DB.prepare(
    "INSERT INTO settings(key,value,updated_at) VALUES(?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at",
  )
    .bind(key, value, now())
    .run();
export async function sha(text: string) {
  return btoa(
    String.fromCharCode(
      ...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text))),
    ),
  );
}
/** Changes must come from the Studio's own pages. */
export const crossSite = (r: Request) => {
  const o = r.headers.get("origin");
  if (o) return o !== new URL(r.url).origin;
  const s = r.headers.get("sec-fetch-site");
  return !!s && s !== "same-origin" && s !== "none";
};
export async function withinLimit(
  env: Env,
  bucket: string,
  who: string,
  limit: number,
  windowMs: number,
) {
  const at = now(),
    key = await sha(`${bucket}:${who}`);
  const row = await env.DB.prepare(
    `INSERT INTO rate_limits(key,hits,reset_at) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET hits=CASE WHEN reset_at<=? THEN 1 ELSE hits+1 END, reset_at=CASE WHEN reset_at<=? THEN excluded.reset_at ELSE reset_at END RETURNING hits`,
  )
    .bind(key, at + windowMs, at, at)
    .first<{ hits: number }>();
  return Number(row?.hits || 0) <= limit;
}
