/** Studio accounts. No email is hard-coded
 * as a permanent owner, so any owner (the client) can remove any other admin completely. */
import type { Env } from "./env";
import { audit, crossSite, fail, j, now, readJson, sha, str, withinLimit } from "./util";

const COOKIE = "__Host-fresh-studio",
  SESSION_DAYS = 14,
  ITERATIONS = 100_000,
  MAX_FAILS = 5,
  LOCK_MS = 15 * 60_000,
  INVITE_MS = 72 * 3600_000;
export type Role = "owner" | "manager";
export type Manager = {
  id: string;
  email: string;
  name: string;
  role: Role;
  status: string;
  password_hash: string;
  password_salt: string;
  password_iterations: number;
  failed_attempts: number;
  locked_until: number | null;
  last_login_at: number | null;
  created_at: number;
};
const b64 = (b: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(b as ArrayBuffer)));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const token = () =>
  b64(crypto.getRandomValues(new Uint8Array(32))).replace(
    /[+/=]/g,
    (c) => ({ "+": "-", "/": "_", "=": "" })[c]!,
  );
const mail = (v: unknown) =>
  String(v ?? "")
    .trim()
    .toLowerCase()
    .slice(0, 254);
const validEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
export function passwordProblem(p: unknown): string | null {
  const s = String(p ?? "");
  if (s.length < 12)
    return "Password must be at least 12 characters. A short sentence is easy to remember.";
  if (s.length > 200) return "Password is too long";
  if (
    new Set(s.toLowerCase()).size < 5 ||
    /^(?:password|qwerty|fresh ?(?:tv|teacher|studio)|admin|123456)[\W\d_]*$/i.test(s)
  )
    return "This password is too easy to guess. Try a short sentence.";
  return null;
}
async function derive(p: string, salt: Uint8Array<ArrayBuffer>, iterations: number) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(p), "PBKDF2", false, [
    "deriveBits",
  ]);
  return b64(
    await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, key, 256),
  );
}
async function hashPassword(p: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return { hash: await derive(p, salt, ITERATIONS), salt: b64(salt) };
}
function same(a: string, b: string) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
const cookieToken = (r: Request) =>
  (r.headers.get("cookie") || "").match(
    /(?:^|;\s*)__Host-fresh-studio=([A-Za-z0-9_-]{20,100})/,
  )?.[1] || "";
const setCookie = (t: string) =>
  `${COOKIE}=${t}; Max-Age=${SESSION_DAYS * 86400}; Path=/; HttpOnly; Secure; SameSite=Strict`;
const network = (r: Request) => r.headers.get("cf-connecting-ip") || "local";
const publicManager = (m: Manager) => ({
  id: m.id,
  email: m.email,
  name: m.name,
  role: m.role,
  status: m.status,
  lastLoginAt: m.last_login_at,
  createdAt: m.created_at,
});

export async function currentManager(env: Env, r: Request): Promise<Manager | null> {
  const t = cookieToken(r);
  if (!t) return null;
  return env.DB.prepare(
    "SELECT m.* FROM manager_sessions s JOIN managers m ON m.id=s.manager_id WHERE s.token_hash=? AND s.expires_at>? AND m.status='active'",
  )
    .bind(await sha(t), now())
    .first<Manager>();
}
async function startSession(env: Env, m: Manager, r: Request) {
  const t = token(),
    at = now();
  await env.DB.batch([
    env.DB.prepare(
      "INSERT INTO manager_sessions(token_hash,manager_id,created_at,expires_at,last_seen_at,user_agent) VALUES(?,?,?,?,?,?)",
    ).bind(
      await sha(t),
      m.id,
      at,
      at + SESSION_DAYS * 86400_000,
      at,
      (r.headers.get("user-agent") || "").slice(0, 200),
    ),
    env.DB.prepare("DELETE FROM manager_sessions WHERE expires_at<?").bind(at),
  ]);
  return j({ manager: publicManager(m) }, 200, { "Set-Cookie": setCookie(t) });
}

/** Sign-in, sign-out and one-time invitation links. These run before any account is known. */
export async function publicAuth(env: Env, r: Request, path: string): Promise<Response | null> {
  if (!path.startsWith("/api/studio/auth/")) return null;
  if (path === "/api/studio/auth/me" && r.method === "GET") {
    const m = await currentManager(env, r);
    return m ? j(publicManager(m)) : fail("Sign in required", 401);
  }
  if (r.method !== "POST") return fail("Not found", 404);
  if (crossSite(r)) return fail("Invalid request origin", 403);
  if (path === "/api/studio/auth/logout") {
    const t = cookieToken(r);
    if (t)
      await env.DB.prepare("DELETE FROM manager_sessions WHERE token_hash=?")
        .bind(await sha(t))
        .run();
    return j({ signedOut: true }, 200, {
      "Set-Cookie": `${COOKIE}=; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Strict`,
    });
  }
  if (!(await withinLimit(env, "auth", network(r), 20, LOCK_MS)))
    return fail("Too many attempts. Try again in 15 minutes.", 429);
  const b = await readJson(r, 4096).catch(() => null);
  if (!b) return fail("Invalid request");
  if (path === "/api/studio/auth/login") {
    const wrong = () =>
      fail(
        "Email or password is not correct, or sign-in is paused for 15 minutes after too many wrong passwords.",
        401,
      );
    const at = now(),
      m = await env.DB.prepare("SELECT * FROM managers WHERE email=?")
        .bind(mail(b["email"]))
        .first<Manager>();
    const pass = String(b["password"] ?? "").slice(0, 200);
    if (!m) {
      await derive(pass, new Uint8Array(16), ITERATIONS);
      return wrong();
    }
    if (m.locked_until && m.locked_until > at) return wrong();
    if (!same(await derive(pass, unb64(m.password_salt), m.password_iterations), m.password_hash)) {
      await env.DB.prepare(
        "UPDATE managers SET locked_until=CASE WHEN failed_attempts+1>=? THEN ? ELSE locked_until END, failed_attempts=CASE WHEN failed_attempts+1>=? THEN 0 ELSE failed_attempts+1 END WHERE id=?",
      )
        .bind(MAX_FAILS, at + LOCK_MS, MAX_FAILS, m.id)
        .run();
      return wrong();
    }
    if (m.status !== "active") return wrong();
    await env.DB.prepare(
      "UPDATE managers SET failed_attempts=0,locked_until=NULL,last_login_at=? WHERE id=?",
    )
      .bind(at, m.id)
      .run();
    return startSession(env, m, r);
  }
  if (path === "/api/studio/auth/invite" || path === "/api/studio/auth/accept") {
    const h = await sha(str(b, "token", 100));
    const inv = await env.DB.prepare(
      "SELECT email,name,role FROM invites WHERE token_hash=? AND used_at IS NULL AND expires_at>?",
    )
      .bind(h, now())
      .first<{ email: string; name: string; role: Role }>();
    if (!inv)
      return fail("This invitation link has expired or was already used. Ask for a new one.", 410);
    if (path === "/api/studio/auth/invite") return j(inv);
    const problem = passwordProblem(b["password"]);
    if (problem) return fail(problem);
    // Claim the link first, so two people can never use the same one.
    const claimed = await env.DB.prepare(
      "UPDATE invites SET used_at=? WHERE token_hash=? AND used_at IS NULL",
    )
      .bind(now(), h)
      .run();
    if (!claimed.meta.changes) return fail("This invitation link was already used.", 410);
    const p = await hashPassword(String(b["password"])),
      at = now(),
      name = str(b, "name", 80) || inv.name;
    await env.DB.prepare(
      `INSERT INTO managers(id,email,name,role,status,password_hash,password_salt,password_iterations,last_login_at,created_by,created_at,updated_at) VALUES(?,?,?,?,'active',?,?,?,?,'invite',?,?)
      ON CONFLICT(email) DO UPDATE SET name=excluded.name,role=excluded.role,status='active',password_hash=excluded.password_hash,password_salt=excluded.password_salt,password_iterations=excluded.password_iterations,failed_attempts=0,locked_until=NULL,updated_at=excluded.updated_at`,
    )
      .bind(crypto.randomUUID(), inv.email, name, inv.role, p.hash, p.salt, ITERATIONS, at, at, at)
      .run();
    const m = (await env.DB.prepare("SELECT * FROM managers WHERE email=?")
      .bind(inv.email)
      .first<Manager>())!;
    await env.DB.prepare("DELETE FROM manager_sessions WHERE manager_id=?").bind(m.id).run();
    await audit(env, inv.email, "joined_studio", "manager", m.id, inv.role);
    return startSession(env, m, r);
  }
  return fail("Not found", 404);
}

/** Team page. Only owners can add or remove people; the last owner can never be removed. */
export async function team(env: Env, r: Request, me: Manager): Promise<Response> {
  if (r.method === "GET") {
    const people = (
      await env.DB.prepare(
        "SELECT * FROM managers ORDER BY role='owner' DESC, created_at",
      ).all<Manager>()
    ).results.map(publicManager);
    const invites =
      me.role === "owner"
        ? (
            await env.DB.prepare(
              "SELECT email,name,role,expires_at FROM invites WHERE used_at IS NULL AND expires_at>? ORDER BY created_at DESC",
            )
              .bind(now())
              .all()
          ).results
        : [];
    return j({ people, invites });
  }
  const b = await readJson(r, 4096),
    action = str(b, "action", 20);
  if (action === "password") {
    const problem = passwordProblem(b["password"]);
    if (problem) return fail(problem);
    if (
      !same(
        await derive(
          String(b["current"] ?? "").slice(0, 200),
          unb64(me.password_salt),
          me.password_iterations,
        ),
        me.password_hash,
      )
    )
      return fail("Your current password is not correct");
    const p = await hashPassword(String(b["password"]));
    await env.DB.batch([
      env.DB.prepare(
        "UPDATE managers SET password_hash=?,password_salt=?,password_iterations=?,updated_at=? WHERE id=?",
      ).bind(p.hash, p.salt, ITERATIONS, now(), me.id),
      env.DB.prepare("DELETE FROM manager_sessions WHERE manager_id=? AND token_hash<>?").bind(
        me.id,
        await sha(cookieToken(r)),
      ),
    ]);
    return j({ changed: true });
  }
  if (me.role !== "owner") return fail("Only an owner can manage the team.", 403);
  if (action === "invite") {
    const email = mail(b["email"]);
    if (!validEmail(email)) return fail("Enter a valid email address");
    const role: Role = str(b, "role") === "owner" ? "owner" : "manager",
      t = token(),
      at = now();
    await env.DB.batch([
      env.DB.prepare("DELETE FROM invites WHERE email=? AND used_at IS NULL").bind(email),
      env.DB.prepare(
        "INSERT INTO invites(token_hash,email,name,role,created_by,created_at,expires_at) VALUES(?,?,?,?,?,?,?)",
      ).bind(await sha(t), email, str(b, "name", 80), role, me.email, at, at + INVITE_MS),
    ]);
    await audit(env, me.email, "invited", "manager", email, role);
    return j({ link: `${new URL(r.url).origin}/studio#invite=${t}`, email, role });
  }
  const target = await env.DB.prepare("SELECT * FROM managers WHERE id=?")
    .bind(str(b, "id", 60))
    .first<Manager>();
  if (!target) return fail("Person not found", 404);
  const lastOwner = async () =>
    target.role === "owner" &&
    target.status === "active" &&
    Number(
      (
        await env.DB.prepare(
          "SELECT COUNT(*) n FROM managers WHERE role='owner' AND status='active'",
        ).first<{ n: number }>()
      )?.n,
    ) <= 1;
  if (action === "remove") {
    if (await lastOwner())
      return fail("Add another owner first. The Studio must always have one.", 409);
    await env.DB.batch([
      env.DB.prepare("DELETE FROM manager_sessions WHERE manager_id=?").bind(target.id),
      env.DB.prepare("DELETE FROM managers WHERE id=?").bind(target.id),
      env.DB.prepare("DELETE FROM invites WHERE email=? AND used_at IS NULL").bind(target.email),
    ]);
    await audit(env, me.email, "removed_person", "manager", target.id, target.email);
    return j({ removed: true });
  }
  if (action === "role") {
    const role: Role = str(b, "role") === "owner" ? "owner" : "manager";
    if (role === "manager" && (await lastOwner()))
      return fail("Add another owner first. The Studio must always have one.", 409);
    await env.DB.prepare("UPDATE managers SET role=?,updated_at=? WHERE id=?")
      .bind(role, now(), target.id)
      .run();
    await audit(env, me.email, "changed_role", "manager", target.id, `${target.email} → ${role}`);
    return j({ changed: true });
  }
  return fail("Unknown action");
}
