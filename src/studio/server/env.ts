/** The parts of Cloudflare the Studio uses, described here so the project needs no extra package. */
type Row = Record<string, unknown>;
export interface Statement {
  bind(...v: unknown[]): Statement;
  first<T = Row>(): Promise<T | null>;
  all<T = Row>(): Promise<{ results: T[] }>;
  run(): Promise<{ meta: { changes: number } }>;
}
export interface Database {
  prepare(sql: string): Statement;
  batch(s: Statement[]): Promise<{ results: unknown[] }[]>;
}
type Meta = { contentType?: string; cacheControl?: string };
type Stored = { key: string; size: number; httpEtag: string; httpMetadata?: Meta };
type Part = { partNumber: number; etag: string };
type Multipart = {
  key: string;
  uploadId: string;
  uploadPart(n: number, b: ReadableStream): Promise<Part>;
  complete(p: Part[]): Promise<Stored>;
  abort(): Promise<void>;
};
export interface Bucket {
  head(k: string): Promise<Stored | null>;
  get(
    k: string,
    o?: { range: { offset: number; length: number } },
  ): Promise<(Stored & { body: ReadableStream }) | null>;
  put(k: string, v: ArrayBuffer, o: { httpMetadata: Meta }): Promise<unknown>;
  delete(k: string | string[]): Promise<void>;
  list(o: {
    prefix: string;
    cursor?: string;
  }): Promise<{ objects: Stored[]; truncated: boolean; cursor?: string }>;
  createMultipartUpload(k: string, o: { httpMetadata: Meta }): Promise<Multipart>;
  resumeMultipartUpload(k: string, id: string): Multipart;
}
export type Limiter = { limit(o: { key: string }): Promise<{ success: boolean }> };
export interface Env {
  DB: Database;
  BUCKET: Bucket;
  EVENT_LIMIT?: Limiter;
  PLAY_LIMIT?: Limiter;
  /** Other addresses of this website that may send traffic, separated by commas. The app's own address always may. */
  SITE_ORIGINS?: string;
  CATALOG_API_BASE?: string;
  /** Reelplexi key created for Fresh TV. A Cloudflare secret; never stored in code or the database. */
  CATALOG_API_KEY?: string;
  /** The same key under the name it was saved with in the Cloudflare dashboard. */
  "Reelplexi-API-KEY"?: string;
  REELPLEXI_PLAYER_KEY?: string;
  /** Random text made once for this Worker. It locks the Reelplexi keys saved in the Studio. */
  STUDIO_SECRET?: string;
  /** Set when the client's own keys (typed in the Studio) are in use. */
  OWN_KEY?: boolean;
  "Reelplexi-PLAYER-KEY"?: string;
}
/** A second Reelplexi key, only for their hosted player. It is visible in the player's address, so it must never be the main key. */
export const playerKey = (env: Env) => {
  const k = (env.REELPLEXI_PLAYER_KEY || env["Reelplexi-PLAYER-KEY"] || "").trim();
  return k && k !== catalogKey(env) ? k : "";
};
export const catalogKey = (env: Env) =>
  (env.CATALOG_API_KEY || env["Reelplexi-API-KEY"] || "").trim();
type Runtime = Request & {
  runtime?: {
    cloudflare?: { env?: Partial<Env>; context?: { waitUntil(p: Promise<unknown>): void } };
  };
};
/** Null where the app runs without the Studio's database (GitHub Pages, previews): the website itself is unaffected. */
export function studioEnv(request?: Request): Env | null {
  const env =
    (request as Runtime | undefined)?.runtime?.cloudflare?.env ??
    (globalThis as { __env__?: Partial<Env> }).__env__;
  return env?.DB && env.BUCKET ? (env as Env) : null;
}
/** Lets work finish after the answer is sent. */
export function later(request: Request, work: Promise<unknown>) {
  const safe = work.catch((e: unknown) =>
    console.error(
      JSON.stringify({
        event: "studio_background_failed",
        error: e instanceof Error ? e.message : String(e),
      }),
    ),
  );
  (request as Runtime).runtime?.cloudflare?.context?.waitUntil(safe);
}
