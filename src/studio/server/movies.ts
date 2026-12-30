/** Movies added in the Studio: details, covers, uploads and publishing. */
import type { Env } from "./env";
import type { Manager } from "./auth";
import { audit, bool, fail, int, j, matchKey, now, readJson, slug, str, weblink } from "./util";

const PART = 16 * 1024 * 1024,
  BIG_PART = 32 * 1024 * 1024,
  MAX_BYTES = 20_000_000_000;
const partFor = (size: number) => (size > 2 * 1024 ** 3 ? BIG_PART : PART);
const MAX_PARTS = Math.ceil(MAX_BYTES / PART);
const ID = /^[0-9a-f-]{36}$/i;
export const GENRES = [
  "Action",
  "Drama",
  "Comedy",
  "Romance",
  "Thriller",
  "Adventure",
  "Mystery",
  "Horror",
  "Family",
  "Sci-Fi",
  "Documentary",
  "Animation",
  "Crime",
  "Fantasy",
];
export const POSTER = /^\/api\/public\/studio\/media\/posters\/[0-9a-f-]{36}\.(jpg|png|webp)$/;
export const RATINGS = new Set(["G", "PG", "13+", "16+", "18+"]);
const safeKey = (id: string, key: string) =>
  ID.test(id) && new RegExp(`^videos/${id}/[0-9a-f-]{36}\\.(mp4|webm)$`, "i").test(key);
const validUploadId = (u: string) =>
  u.length > 0 && u.length <= 8192 && !/[\u0000-\u001f\u007f]/.test(u);
const realImage = (type: string, buf: ArrayBuffer) => {
  const d = new Uint8Array(buf),
    t = (a: number, b: number) => String.fromCharCode(...d.slice(a, b));
  return type === "image/jpeg"
    ? d[0] === 0xff && d[1] === 0xd8 && d[2] === 0xff
    : type === "image/png"
      ? [137, 80, 78, 71].every((v, i) => d[i] === v)
      : type === "image/webp"
        ? t(0, 4) === "RIFF" && t(8, 12) === "WEBP"
        : false;
};

export async function upload(env: Env, r: Request, me: Manager): Promise<Response> {
  const exists = async (id: string) =>
    ID.test(id) && !!(await env.DB.prepare("SELECT 1 FROM titles WHERE id=?").bind(id).first());
  if (r.method === "PUT") {
    const q = new URL(r.url).searchParams,
      id = q.get("titleId") || "",
      part = Number(q.get("part")),
      length = Number(r.headers.get("content-length"));
    const key = r.headers.get("x-studio-upload-key") || "",
      uploadId = r.headers.get("x-studio-upload-id") || "";
    if (!safeKey(id, key) || !validUploadId(uploadId))
      return fail("Invalid storage upload session. Start the upload again.");
    if (!Number.isInteger(part) || part < 1 || part > MAX_PARTS)
      return fail("Invalid upload part number");
    if (!Number.isInteger(length) || length < 1 || length > BIG_PART || !r.body)
      return fail("Invalid part size");
    if (!(await exists(id))) return fail("Movie draft not found", 404);
    try {
      return j(await env.BUCKET.resumeMultipartUpload(key, uploadId).uploadPart(part, r.body));
    } catch (e) {
      const m = e instanceof Error ? e.message : "unknown error";
      if (/NoSuchUpload|upload does not exist|not found/i.test(m))
        return fail(
          "This upload session has expired. Select the file again to start a fresh upload.",
          410,
        );
      return fail(`Could not upload part ${part}: ${m}`, 502);
    }
  }
  if (r.method !== "POST") return fail("Not found", 404);
  const b = await readJson(r),
    action = str(b, "action", 20),
    id = str(b, "titleId", 60);
  if (!(await exists(id))) return fail("Save a movie draft first", 404);
  if (action === "start") {
    const size = Number(b["fileBytes"]),
      mime = str(b, "contentType", 60);
    if (!Number.isSafeInteger(size) || size <= 0 || size > MAX_BYTES)
      return fail("Choose a movie below 20 GB");
    if (!["video/mp4", "video/webm"].includes(mime)) return fail("Use an MP4 or WebM movie file");
    const key = `videos/${id}/${crypto.randomUUID()}.${mime === "video/webm" ? "webm" : "mp4"}`;
    const session = await env.BUCKET.createMultipartUpload(key, {
      httpMetadata: { contentType: mime, cacheControl: "private, no-store" },
    });
    return j({ key, uploadId: session.uploadId, partBytes: partFor(size) });
  }
  const key = str(b, "key", 300),
    uploadId = String(b["uploadId"] || "");
  if (!safeKey(id, key) || !validUploadId(uploadId))
    return fail("Invalid storage upload session. Start the upload again.");
  const session = env.BUCKET.resumeMultipartUpload(key, uploadId);
  if (action === "abort") {
    await session.abort();
    return j({ aborted: true });
  }
  if (action !== "finish") return fail("Invalid upload action");
  const size = Number(b["fileBytes"]),
    parts = b["parts"] as { partNumber: number; etag: string }[];
  if (
    !Number.isSafeInteger(size) ||
    size < 1 ||
    !Array.isArray(parts) ||
    !parts.length ||
    parts.length > MAX_PARTS
  )
    return fail("Invalid file or uploaded parts");
  if (
    parts.some(
      (p, i) =>
        !p ||
        p.partNumber !== i + 1 ||
        typeof p.etag !== "string" ||
        !p.etag ||
        p.etag.length > 1024,
    )
  )
    return fail("Upload parts are incomplete or out of order");
  try {
    const object = await session.complete(parts);
    if (object.size !== size) {
      await env.BUCKET.delete(key);
      return fail("Uploaded file size does not match. Please start the upload again.", 409);
    }
    const old = await env.DB.prepare("SELECT video_uid FROM titles WHERE id=?")
      .bind(id)
      .first<{ video_uid: string }>();
    await env.DB.prepare(
      "UPDATE titles SET video_uid=?,source_file=?,file_bytes=?,status='draft',published_at=NULL,updated_at=? WHERE id=?",
    )
      .bind(`r2:${key}`, str(b, "fileName", 250), size, now(), id)
      .run();
    // A replaced video is no longer used by anything; remove it so it does not cost storage.
    if (
      old?.video_uid.startsWith("r2:") &&
      safeKey(id, old.video_uid.slice(3)) &&
      old.video_uid !== `r2:${key}`
    )
      await env.BUCKET.delete(old.video_uid.slice(3));
    await audit(
      env,
      me.email,
      "uploaded_movie",
      "title",
      id,
      `${str(b, "fileName", 250)} (${size} bytes)`,
    );
    return j({ uploaded: true, videoUid: `r2:${key}`, quality: null, bytes: size });
  } catch (e) {
    return fail(`Movie upload failed: ${e instanceof Error ? e.message : "unknown error"}`);
  }
}

export async function titles(env: Env, r: Request, me: Manager): Promise<Response> {
  if (r.method === "GET") {
    const rows = (
      await env.DB.prepare(
        "SELECT t.*, v.name AS vj_name,(SELECT COUNT(*) FROM title_episodes e WHERE e.title_id=t.id) AS episodes FROM titles t LEFT JOIN vjs v ON v.id=t.vj_id ORDER BY t.created_at DESC LIMIT 5000",
      ).all()
    ).results;
    return j({ titles: rows });
  }
  if (r.method === "DELETE") {
    const id = new URL(r.url).searchParams.get("id") || "";
    const t = await env.DB.prepare("SELECT title,status,poster_url FROM titles WHERE id=?")
      .bind(id)
      .first<{ title: string; status: string; poster_url: string }>();
    if (!t || !ID.test(id)) return fail("Movie not found", 404);
    if (t.status === "published") return fail("Unpublish this movie first, then delete it", 409);
    let cursor: string | undefined;
    do {
      const page = await env.BUCKET.list({
        prefix: `videos/${id}/`,
        ...(cursor ? { cursor } : {}),
      });
      if (page.objects.length) await env.BUCKET.delete(page.objects.map((o) => o.key));
      cursor = page.truncated ? page.cursor : undefined;
    } while (cursor);
    if (t.poster_url.startsWith("/api/public/studio/media/posters/"))
      await env.BUCKET.delete(t.poster_url.replace("/api/public/studio/media/", ""));
    await env.DB.prepare("DELETE FROM titles WHERE id=?").bind(id).run();
    await audit(env, me.email, "deleted_draft", "title", id, t.title);
    return j({ deleted: true });
  }
  if (r.method !== "POST") return fail("Not found", 404);
  const b = await readJson(r),
    name = str(b, "title", 120),
    id = str(b, "id", 60);
  if (name.length < 1) return fail("Movie title is required");
  const vjId = str(b, "vjId", 60) || null;
  if (vjId && !(await env.DB.prepare("SELECT 1 FROM vjs WHERE id=?").bind(vjId).first()))
    return fail("Select a valid VJ");
  const poster = str(b, "posterUrl", 900);
  if (poster && !POSTER.test(poster) && !weblink(poster)) return fail("Upload the cover again");
  const f = [
    name,
    str(b, "kind") === "Series" ? "Series" : "Movie",
    GENRES.includes(str(b, "genre")) ? str(b, "genre") : "Drama",
    str(b, "synopsis", 2500),
    int(b, "year", new Date().getUTCFullYear(), 1900, 2100),
    int(b, "minutes", 90, 1, 1000),
    RATINGS.has(str(b, "rating")) ? str(b, "rating") : "13+",
    str(b, "language", 50) || "Luganda",
    vjId,
    poster,
    bool(b, "featured") ? 1 : 0,
    bool(b, "rightsConfirmed") ? 1 : 0,
    matchKey(name, int(b, "year", new Date().getUTCFullYear(), 1900, 2100)),
    now(),
  ];
  if (id) {
    const old = await env.DB.prepare("SELECT status FROM titles WHERE id=?")
      .bind(id)
      .first<{ status: string }>();
    if (!old) return fail("Movie not found", 404);
    if (old.status === "published" && !bool(b, "rightsConfirmed"))
      return fail("A live movie must keep its rights confirmation. Unpublish it first.", 409);
    await env.DB.prepare(
      "UPDATE titles SET title=?,kind=?,genre=?,synopsis=?,year=?,minutes=?,rating=?,language=?,vj_id=?,poster_url=?,featured=?,rights_confirmed=?,match_key=?,updated_at=? WHERE id=?",
    )
      .bind(...f, id)
      .run();
    await audit(env, me.email, "updated_movie", "title", id, name);
    return j({ id });
  }
  const nid = crypto.randomUUID(),
    at = now();
  await env.DB.prepare(
    "INSERT INTO titles(id,slug,title,kind,genre,synopsis,year,minutes,rating,language,vj_id,poster_url,featured,rights_confirmed,match_key,updated_at,created_at,created_by) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
  )
    .bind(nid, `${slug(name)}-${nid.slice(0, 8)}`, ...f, at, me.email)
    .run();
  await audit(env, me.email, "created_movie", "title", nid, name);
  return j({ id: nid }, 201);
}

export async function publish(env: Env, r: Request, me: Manager): Promise<Response> {
  const b = await readJson(r),
    id = str(b, "id", 60),
    action = str(b, "action", 20);
  const t = await env.DB.prepare(
    "SELECT title,video_uid,video_url,rights_confirmed,(SELECT COUNT(*) FROM title_episodes e WHERE e.title_id=titles.id) AS episodes FROM titles WHERE id=?",
  )
    .bind(id)
    .first<{
      title: string;
      video_uid: string;
      video_url: string;
      rights_confirmed: number;
      episodes: number;
    }>();
  if (!t) return fail("Movie not found", 404);
  if (action === "unpublish") {
    await env.DB.prepare(
      "UPDATE titles SET status='draft',published_at=NULL,updated_at=? WHERE id=?",
    )
      .bind(now(), id)
      .run();
    await audit(env, me.email, "unpublished", "title", id, t.title);
    return j({ unpublished: true });
  }
  if (action !== "publish") return fail("Invalid publishing action");
  if (!t.rights_confirmed)
    return fail("Tick “I confirm distribution rights” before publishing", 409);
  if (t.video_uid) {
    const key = t.video_uid.slice(3);
    if (!t.video_uid.startsWith("r2:") || !safeKey(id, key))
      return fail("Upload the video before publishing", 409);
    const o = await env.BUCKET.head(key);
    if (!o?.size) return fail("The video upload is incomplete", 409);
  } else if (!t.video_url && !t.episodes)
    return fail("Upload a video or add its link before publishing", 409);
  await env.DB.prepare(
    "UPDATE titles SET status='published',published_at=?,updated_at=? WHERE id=?",
  )
    .bind(now(), now(), id)
    .run();
  await audit(env, me.email, "published", "title", id, t.title);
  return j({ published: true });
}

export async function poster(env: Env, r: Request, me: Manager): Promise<Response> {
  if (Number(r.headers.get("content-length")) > 9 * 1024 * 1024)
    return fail("Image must be smaller than 8 MB");
  const file = (await r.formData()).get("file") as unknown as File | null;
  if (!file || typeof file === "string") return fail("Choose an image file");
  const ext = (
    { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as Record<string, string>
  )[file.type];
  if (!ext) return fail("Only JPEG, PNG and WebP are supported");
  if (file.size > 8 * 1024 * 1024) return fail("Image must be smaller than 8 MB");
  const data = await file.arrayBuffer();
  if (!realImage(file.type, data)) return fail("This file is not a real JPEG, PNG or WebP picture");
  const key = `posters/${crypto.randomUUID()}.${ext}`;
  await env.BUCKET.put(key, data, {
    httpMetadata: { contentType: file.type, cacheControl: "public, max-age=86400" },
  });
  await audit(env, me.email, "uploaded_cover", "asset", key, file.name);
  return j({ url: `/api/public/studio/media/${key}` }, 201);
}

export async function vjs(env: Env, r: Request, me: Manager): Promise<Response> {
  if (r.method === "GET")
    return j({
      vjs: (
        await env.DB.prepare(
          "SELECT v.id,v.name,v.aliases,v.status,COUNT(t.id) AS movies FROM vjs v LEFT JOIN titles t ON t.vj_id=v.id GROUP BY v.id ORDER BY v.name",
        ).all()
      ).results,
    });
  const b = await readJson(r),
    name = str(b, "name", 90),
    id = str(b, "id", 60);
  if (name.length < 2) return fail("VJ name is required");
  if (id) {
    await env.DB.prepare("UPDATE vjs SET name=?,aliases=?,status=?,updated_at=? WHERE id=?")
      .bind(
        name,
        str(b, "aliases", 300),
        str(b, "status") === "inactive" ? "inactive" : "active",
        now(),
        id,
      )
      .run();
    return j({ id });
  }
  if (await env.DB.prepare("SELECT 1 FROM vjs WHERE lower(name)=lower(?)").bind(name).first())
    return fail("This VJ is already in the list", 409);
  const nid = crypto.randomUUID();
  await env.DB.prepare(
    "INSERT INTO vjs(id,slug,name,aliases,created_at,updated_at) VALUES(?,?,?,?,?,?)",
  )
    .bind(nid, `${slug(name)}-${nid.slice(0, 8)}`, name, str(b, "aliases", 300), now(), now())
    .run();
  await audit(env, me.email, "added_vj", "vj", nid, name);
  return j({ id: nid }, 201);
}

/** Streams a stored video with seeking (HTTP Range) support. */
export async function serveVideo(
  env: Env,
  r: Request,
  key: string,
  isPublic: boolean,
): Promise<Response> {
  const head = await env.BUCKET.head(key);
  if (!head) return new Response("Not found", { status: 404 });
  const h = new Headers({
    "Accept-Ranges": "bytes",
    "Content-Type": head.httpMetadata?.contentType || "video/mp4",
    ETag: head.httpEtag,
    "Cache-Control": isPublic ? "public, max-age=3600" : "private, no-store",
    "X-Content-Type-Options": "nosniff",
  });
  const m = /^bytes=(\d*)-(\d*)$/.exec(r.headers.get("range") || "");
  let start = 0,
    end = head.size - 1,
    status = 200;
  if (m && (m[1] || m[2])) {
    if (m[1]) {
      start = Number(m[1]);
      if (m[2]) end = Math.min(end, Number(m[2]));
    } else start = Math.max(0, head.size - Number(m[2]));
    if (start > end || start >= head.size)
      return new Response(null, {
        status: 416,
        headers: { "Content-Range": `bytes */${head.size}` },
      });
    status = 206;
    h.set("Content-Range", `bytes ${start}-${end}/${head.size}`);
  }
  h.set("Content-Length", String(end - start + 1));
  if (r.method === "HEAD") return new Response(null, { status, headers: h });
  const o = await env.BUCKET.get(key, { range: { offset: start, length: end - start + 1 } });
  return o
    ? new Response(o.body, { status, headers: h })
    : new Response("Not found", { status: 404 });
}
export async function servePoster(env: Env, name: string): Promise<Response> {
  if (!/^[0-9a-f-]{36}\.(jpg|png|webp)$/.test(name))
    return new Response("Not found", { status: 404 });
  const o = await env.BUCKET.get(`posters/${name}`);
  if (!o) return new Response("Not found", { status: 404 });
  return new Response(o.body, {
    headers: {
      "Content-Type": o.httpMetadata?.contentType || "image/jpeg",
      "Cache-Control": "public, max-age=86400",
      ETag: o.httpEtag,
      "X-Content-Type-Options": "nosniff",
      "Access-Control-Allow-Origin": "*",
    },
  });
}
