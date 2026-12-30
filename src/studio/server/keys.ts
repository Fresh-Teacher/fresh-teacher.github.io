/** The client's own Reelplexi keys, typed once in the Studio. They are stored locked (AES-GCM) and only this server can open them. */
import type { Env } from "./env";
import { getSetting, now, setSetting } from "./util";

const NAME = "own_reelplexi";
export type OwnKeys = { main: string; player: string; at: number; by: string };
const b64 = (b: Uint8Array) => btoa(String.fromCharCode(...b)),
  raw = (t: string) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
async function lock(env: Env) {
  const hash = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(`fresh-tv-studio:${env.STUDIO_SECRET}`),
  );
  return crypto.subtle.importKey("raw", hash, "AES-GCM", false, ["encrypt", "decrypt"]);
}
let memo: { at: number; keys: OwnKeys | null } | null = null;
export async function ownKeys(env: Env): Promise<OwnKeys | null> {
  if (memo && now() - memo.at < 15_000) return memo.keys;
  let keys: OwnKeys | null = null;
  const saved = env.STUDIO_SECRET ? await getSetting(env, NAME) : "";
  if (saved)
    try {
      const [iv, data] = saved.split(".") as [string, string];
      keys = JSON.parse(
        new TextDecoder().decode(
          await crypto.subtle.decrypt({ name: "AES-GCM", iv: raw(iv) }, await lock(env), raw(data)),
        ),
      ) as OwnKeys;
    } catch {
      console.error(JSON.stringify({ event: "studio_keys_unreadable" }));
    }
  memo = { at: now(), keys };
  return keys;
}
export async function saveKeys(env: Env, keys: OwnKeys | null) {
  if (!keys) await env.DB.prepare("DELETE FROM settings WHERE key=?").bind(NAME).run();
  else {
    const iv = crypto.getRandomValues(new Uint8Array(12)),
      data = await crypto.subtle.encrypt(
        { name: "AES-GCM", iv },
        await lock(env),
        new TextEncoder().encode(JSON.stringify(keys)),
      );
    await setSetting(env, NAME, `${b64(iv)}.${b64(new Uint8Array(data))}`);
  }
  memo = null;
}
export const keyedEnv = (env: Env, k: { main: string; player: string }): Env => ({
  ...env,
  CATALOG_API_KEY: k.main,
  REELPLEXI_PLAYER_KEY: k.player,
  "Reelplexi-PLAYER-KEY": "",
  OWN_KEY: true,
});
/** From here on every Reelplexi request uses the client's own key, when he has added one. */
export async function withKeys(env: Env): Promise<Env> {
  const k = await ownKeys(env);
  return k ? keyedEnv(env, k) : env;
}
