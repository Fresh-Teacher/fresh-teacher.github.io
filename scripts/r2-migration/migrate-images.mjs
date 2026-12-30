// Copies the files named by one list in manifests/ into a Cloudflare R2
// bucket: images (.github/workflows/migrate-images.yml), songs for a list with
// "kind": "audio" (.github/workflows/migrate-songs.yml) or library documents
// for a list with "kind": "document" (.github/workflows/migrate-documents.yml).
// Files are held in memory only; the one thing written is the report.
//
// A list (manifests/<name>.json) takes one of four shapes:
//   [{ key, source }]  or  { items: [{ key, source }] }   exact R2 key per address
//   { keyPrefix, urls: [...] }       key = keyPrefix + hash of the address + extension
//                                    (a list in its own order, so LIMIT takes a mixed sample)
//   { keyPrefix, folder, repo?, commit? }   every image in a folder, of this
//                                    repository or of a public GitHub repository
//   { keyPrefix, catalog, repo, commit }   every track's audio_url in a folder of
//                                    artist files, most popular artist first;
//                                    key = keyPrefix + hash of the address + extension
//
// Environment:
//   MANIFEST            list name, for example "music" (required)
//   SHARD               "2/3" handles the second third of the list (default: all)
//   LIMIT               only the first N files of the list, in the list's own order
//   MAX_GB              stop once this run has uploaded this much (shared evenly by the shards)
//   R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME  (required unless DRY_RUN)
//   R2_PUBLIC_BASE_URL  public address of the bucket, used in the report
//   DRY_RUN=true        only check that each image can be read
//   OVERWRITE=true      upload again even when the file is already in the bucket
//   CONCURRENCY         parallel transfers (default 16)
//   FETCH_TIMEOUT_MS    per download (default 20000);  FETCH_ATTEMPTS (default 3)

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, readdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(here, "../..");
const setting = (name) => (process.env[name] || "").trim();

const MANIFEST = setting("MANIFEST");
const DRY_RUN = setting("DRY_RUN") === "true";
const OVERWRITE = setting("OVERWRITE") === "true";
const CONCURRENCY = Math.max(1, Number(setting("CONCURRENCY")) || 16);
const TIMEOUT_MS = Math.max(1000, Number(setting("FETCH_TIMEOUT_MS")) || 20_000);
const ATTEMPTS = Math.max(1, Number(setting("FETCH_ATTEMPTS")) || 3);
const PUBLIC_BASE = setting("R2_PUBLIC_BASE_URL").replace(/\/+$/, "");
const LIMIT = Math.max(0, Math.floor(Number(setting("LIMIT")) || 0));
const MAX_GB = Math.max(0, Number(setting("MAX_GB")) || 0);
const MEGABYTE = 1024 * 1024;
// Set from the list in main(): "image", "audio" or "document", and the largest file accepted.
let KIND = "image";
let MAX_BYTES = 15 * MEGABYTE;

const IMAGE_TYPE_BY_EXT = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".avif": "image/avif",
};
const AUDIO_TYPE_BY_EXT = {
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".m4a": "audio/mp4",
  ".aac": "audio/aac",
  ".ogg": "audio/ogg",
};
const TYPE_BY_EXT = { ...IMAGE_TYPE_BY_EXT, ...AUDIO_TYPE_BY_EXT };
const DOCUMENT_TYPE_BY_EXT = {
  ".pdf": "application/pdf",
  ".doc": "application/msword",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".ppt": "application/vnd.ms-powerpoint",
  ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ".xls": "application/vnd.ms-excel",
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ".rtf": "application/rtf",
  ".zip": "application/zip",
  ".rar": "application/vnd.rar",
};
const EXT_BY_DOCUMENT_TYPE = Object.fromEntries(
  Object.entries(DOCUMENT_TYPE_BY_EXT).map(([ext, type]) => [type, ext]),
);
const KIND_LABEL = { image: "an image", audio: "a song", document: "a document" };

class SourceError extends Error {}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** The image type the first bytes prove, or "" when they prove nothing. */
function sniffType(body) {
  const ascii = (start, end) => body.subarray(start, end).toString("latin1");
  if (body.length < 12) return "";
  if (body[0] === 0xff && body[1] === 0xd8) return "image/jpeg";
  if (ascii(1, 4) === "PNG") return "image/png";
  if (ascii(0, 3) === "GIF") return "image/gif";
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  if (ascii(4, 8) === "ftyp" && /avif|avis/.test(ascii(8, 12))) return "image/avif";
  if (body[0] === 0 && body[1] === 0 && body[2] === 1 && body[3] === 0) return "image/x-icon";
  const head = ascii(0, 600).toLowerCase();
  if (head.includes("<svg")) return "image/svg+xml";
  return "";
}

/** The audio type the first bytes prove, or "" when they prove nothing. */
function sniffAudioType(body) {
  const ascii = (start, end) => body.subarray(start, end).toString("latin1");
  if (body.length < 12) return "";
  if (ascii(0, 3) === "ID3") return "audio/mpeg";
  if (body[0] === 0xff && (body[1] & 0xe0) === 0xe0) return "audio/mpeg";
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WAVE") return "audio/wav";
  if (ascii(0, 4) === "OggS") return "audio/ogg";
  if (ascii(4, 8) === "ftyp") return "audio/mp4";
  return "";
}

/**
 * The document type the first bytes prove, or "" when they prove nothing.
 * Word, PowerPoint and Excel share one container, so the name decides between them.
 */
function sniffDocumentType(body, name) {
  const ascii = (start, end) => body.subarray(start, end).toString("latin1");
  if (body.length < 12) return "";
  const named = DOCUMENT_TYPE_BY_EXT[path.extname(name).toLowerCase()] || "";
  if (ascii(0, 1024).includes("%PDF-")) return DOCUMENT_TYPE_BY_EXT[".pdf"];
  if (ascii(0, 5) === "{\\rtf") return DOCUMENT_TYPE_BY_EXT[".rtf"];
  if (ascii(0, 4) === "Rar!") return DOCUMENT_TYPE_BY_EXT[".rar"];
  if (ascii(0, 2) === "PK" && body[2] <= 8 && body[3] <= 8) {
    if (/\.(docx|pptx|xlsx|zip)$/i.test(name)) return named;
    // No usable name: the folders inside an Office file say which kind it is.
    const inside = ascii(0, 4096);
    if (inside.includes("word/")) return DOCUMENT_TYPE_BY_EXT[".docx"];
    if (inside.includes("ppt/")) return DOCUMENT_TYPE_BY_EXT[".pptx"];
    if (inside.includes("xl/")) return DOCUMENT_TYPE_BY_EXT[".xlsx"];
    if (inside.includes("[Content_Types].xml")) {
      if (body.includes("word/document.xml")) return DOCUMENT_TYPE_BY_EXT[".docx"];
      if (body.includes("ppt/presentation.xml")) return DOCUMENT_TYPE_BY_EXT[".pptx"];
      if (body.includes("xl/workbook.xml")) return DOCUMENT_TYPE_BY_EXT[".xlsx"];
    }
    return DOCUMENT_TYPE_BY_EXT[".zip"];
  }
  if (body.readUInt32BE(0) === 0xd0cf11e0) {
    return /\.(doc|ppt|xls)$/i.test(name) ? named : DOCUMENT_TYPE_BY_EXT[".doc"];
  }
  // A few library entries are scanned pages saved as pictures.
  return sniffType(body);
}

/** The file name a download announces in its Content-Disposition header, or "". */
function announcedName(disposition) {
  const encoded = /filename\*\s*=\s*(?:UTF-8|utf-8)''([^;]+)/.exec(disposition || "");
  if (encoded) {
    try {
      return decodeURIComponent(encoded[1].trim());
    } catch {
      // Fall through to the plain form.
    }
  }
  const plain = /filename\s*=\s*("([^"]*)"|[^;]+)/.exec(disposition || "");
  return plain ? (plain[2] ?? plain[1]).trim() : "";
}

/** The name a document downloads under: the source's own name, ending in the right extension. */
function downloadName(item, announced, contentType) {
  let name = announced;
  if (!name) {
    try {
      const url = new URL(item.source);
      const fromQuery = [...url.searchParams.values()].find(
        (value) => DOCUMENT_TYPE_BY_EXT[path.extname(value).toLowerCase()],
      );
      name = fromQuery || decodeURIComponent(url.pathname.split("/").filter(Boolean).pop() || "");
    } catch {
      name = "";
    }
  }
  name = name
    .split("/")
    .pop()
    .replace(/[\u0000-\u001f"\\]/g, "")
    .trim()
    .slice(-150);
  const ext = EXT_BY_DOCUMENT_TYPE[contentType] || "";
  if (!name || name.includes("?")) name = path.basename(item.key);
  if (ext && path.extname(name).toLowerCase() !== ext) name += ext;
  return name;
}

/** Rejects web pages and empty files; returns the content type to store. */
function checkFile(body, key, header = "", name = "") {
  if (body.length === 0) throw new SourceError("source returned an empty file");
  if (body.length > MAX_BYTES) {
    throw new SourceError(`file is larger than ${MAX_BYTES / MEGABYTE} MB`);
  }
  if (KIND === "document") {
    const type = sniffDocumentType(body, name || key);
    if (type) return type;
    const opening = body.subarray(0, 300).toString("latin1").trimStart().toLowerCase();
    const page = opening.startsWith("<!doctype") || opening.startsWith("<html");
    throw new SourceError(
      page || header.includes("html")
        ? "source is a web page, not a document (it may be private or removed)"
        : `source is not a document (${header || "no content type"})`,
    );
  }
  const sniffed = KIND === "audio" ? sniffAudioType(body) : sniffType(body);
  if (sniffed) return sniffed;
  const start = body.subarray(0, 300).toString("latin1").trimStart().toLowerCase();
  if (start.startsWith("<!doctype") || start.startsWith("<html") || header.includes("html")) {
    throw new SourceError(`source is a web page, not ${KIND_LABEL[KIND]}`);
  }
  if (header.startsWith(`${KIND}/`)) return header;
  const types = KIND === "audio" ? AUDIO_TYPE_BY_EXT : IMAGE_TYPE_BY_EXT;
  const byExt = types[path.extname(key).toLowerCase()];
  if (!byExt) throw new SourceError(`source is not ${KIND} (${header || "no content type"})`);
  return byExt;
}

/**
 * The address a file is downloaded from. Google Drive and Google Docs links in
 * the library open a viewer page, so they are swapped for Google's download address.
 */
export function downloadAddress(source) {
  let url;
  try {
    url = new URL(source);
  } catch {
    return source;
  }
  if (url.hostname !== "drive.google.com" && url.hostname !== "docs.google.com") return source;
  if (url.pathname.includes("/export")) return source;
  const id =
    /\/(?:file|document|presentation|spreadsheets)\/d\/([\w-]{15,})/.exec(url.pathname)?.[1] ||
    url.searchParams.get("id");
  if (!id) return source;
  return `https://drive.usercontent.google.com/download?id=${encodeURIComponent(id)}&export=download&confirm=t`;
}

/**
 * The headers Chrome sends when a visitor opens a file from the host's own
 * pages. Several hosts answer an unknown client with a web page or HTTP 403.
 */
function browserHeaders(address) {
  const headers = {
    "User-Agent":
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    Accept:
      KIND === "document"
        ? "text/html,application/xhtml+xml,application/xml;q=0.9,application/pdf,*/*;q=0.8"
        : `${KIND}/*,*/*;q=0.8`,
    "Accept-Language": "en-US,en;q=0.9",
    "Sec-CH-UA": '"Google Chrome";v="131", "Chromium";v="131", "Not_A Brand";v="24"',
    "Sec-CH-UA-Mobile": "?0",
    "Sec-CH-UA-Platform": '"Windows"',
    "Sec-Fetch-Dest": KIND === "document" ? "document" : KIND,
    "Sec-Fetch-Mode": KIND === "document" ? "navigate" : "no-cors",
    "Sec-Fetch-Site": "same-origin",
    "Upgrade-Insecure-Requests": "1",
  };
  try {
    headers.Referer = `${new URL(address).origin}/`;
  } catch {
    // An address that cannot be parsed fails in fetch with its own message.
  }
  return headers;
}

/** Reads one file into memory, retrying temporary failures. */
async function readImage(item) {
  if (item.file) {
    const body = await readFile(item.file).catch((error) => {
      throw new SourceError(error.message);
    });
    return { body, contentType: checkFile(body, item.key) };
  }
  let lastError;
  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    try {
      const address = KIND === "document" ? downloadAddress(item.source) : item.source;
      const res = await fetch(address, {
        redirect: "follow",
        signal: AbortSignal.timeout(TIMEOUT_MS),
        headers: browserHeaders(address),
      });
      if (!res.ok) {
        lastError = new SourceError(`source answered HTTP ${res.status}`);
        // A missing or forbidden file will not appear on a retry.
        if (res.status < 500 && res.status !== 429 && res.status !== 408) throw lastError;
      } else {
        const body = Buffer.from(await res.arrayBuffer());
        const header = (res.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
        if (KIND !== "document") return { body, contentType: checkFile(body, item.key, header) };
        const announced = announcedName(res.headers.get("content-disposition"));
        const contentType = checkFile(body, item.key, header, announced);
        return { body, contentType, fileName: downloadName(item, announced, contentType) };
      }
    } catch (error) {
      // Our own verdicts are final; network errors and timeouts are tried again.
      if (error instanceof SourceError && !/HTTP (5\d\d|429|408)/.test(error.message)) throw error;
      lastError = error;
    }
    if (attempt < ATTEMPTS) await sleep(1500 * attempt);
  }
  throw new SourceError(lastError?.message || "source could not be reached");
}

/** Says what R2 answered, since the upload library reports a bare "UnknownError" for 403. */
function describeBucketError(error) {
  const status = error?.$metadata?.httpStatusCode;
  const name = error?.name && error.name !== "Unknown" ? error.name : "";
  const hint =
    status === 403
      ? " (access denied: the R2_SECRET_ACCESS_KEY secret is wrong, or the token may not write to this bucket)"
      : status === 404
        ? " (bucket not found: check the bucket name and account ID)"
        : "";
  return `R2 answered ${status ? `HTTP ${status}` : "with no status"} ${name || error?.message || ""}${hint}`.trim();
}

async function createBucketClient() {
  const names = ["R2_ACCOUNT_ID", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY", "R2_BUCKET_NAME"];
  const missing = names.filter((name) => !setting(name));
  if (missing.length > 0) {
    throw new Error(
      `Missing settings: ${missing.join(", ")}. Add them as GitHub repository secrets.`,
    );
  }
  const { S3Client, PutObjectCommand, ListObjectsV2Command } = await import("@aws-sdk/client-s3");
  const client = new S3Client({
    region: "auto",
    endpoint: `https://${setting("R2_ACCOUNT_ID")}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: setting("R2_ACCESS_KEY_ID"),
      secretAccessKey: setting("R2_SECRET_ACCESS_KEY"),
    },
  });
  const Bucket = setting("R2_BUCKET_NAME");
  return {
    /** Every key already stored under a prefix: one request per 1000 files. */
    async list(Prefix) {
      const keys = [];
      let ContinuationToken;
      do {
        const page = await client.send(
          new ListObjectsV2Command({ Bucket, Prefix, ContinuationToken }),
        );
        for (const object of page.Contents || []) keys.push(object.Key);
        ContinuationToken = page.IsTruncated ? page.NextContinuationToken : undefined;
      } while (ContinuationToken);
      return keys;
    },
    /** fileName, for documents, is the name the browser saves the file under. */
    async put(Key, body, contentType, fileName) {
      const disposition = fileName
        ? `inline; filename="${fileName.replace(/[^\x20-\x7e]/g, "_")}"; filename*=UTF-8''${encodeURIComponent(fileName).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)}`
        : undefined;
      await client.send(
        new PutObjectCommand({
          Bucket,
          Key,
          Body: body,
          ContentType: contentType,
          CacheControl: "public, max-age=31536000, immutable",
          ...(disposition ? { ContentDisposition: disposition } : {}),
        }),
      );
    },
  };
}

/** Unpacks one folder of a public GitHub repository, at a fixed commit, from GitHub's archive download. */
function fetchFolder(repo, commit, folder, into) {
  execFileSync(
    "bash",
    [
      "-o",
      "pipefail",
      "-c",
      'curl -fsSL --retry 3 "$ARCHIVE" | tar -xz -C "$INTO" --strip-components=1 --wildcards "*/$FOLDER/*"',
    ],
    {
      stdio: "inherit",
      env: {
        ...process.env,
        ARCHIVE: `https://codeload.github.com/${repo}/tar.gz/${commit}`,
        INTO: into,
        FOLDER: folder,
      },
    },
  );
}

async function listImages(dir) {
  const files = [];
  for (const entry of await readdir(dir, { withFileTypes: true, recursive: true })) {
    if (entry.isFile() && IMAGE_TYPE_BY_EXT[path.extname(entry.name).toLowerCase()]) {
      files.push(path.join(entry.parentPath, entry.name));
    }
  }
  return files;
}

/**
 * Every track of a folder of artist files ({ artist: { alltime_rank }, tracks: [{ audio_url }] }),
 * the most popular artist first, so LIMIT picks the songs people play most.
 */
async function loadCatalog(dir, keyPrefix) {
  const artists = [];
  for (const name of (await readdir(dir)).sort()) {
    if (!name.endsWith(".json")) continue;
    const { artist, tracks } = JSON.parse(await readFile(path.join(dir, name), "utf8"));
    const rank = Number(artist?.alltime_rank) || Number.MAX_SAFE_INTEGER;
    const sources = (tracks || []).map((track) => track.audio_url).filter(Boolean);
    artists.push({ rank, sources });
  }
  artists.sort((a, b) => a.rank - b.rank);
  return artists.flatMap(({ sources }) =>
    sources.map((source) => ({ key: keyForUrl(keyPrefix, source), source })),
  );
}

/**
 * The R2 key of a file known only by its address: stable, so the site can compute it too.
 * A document's extension is read from the address alone: the end of its path or, failing
 * that, the first query value that ends in one (ASBAT's key=, TutorView's file=). An
 * address that shows none (Google Drive) gets a key without an extension.
 */
export function keyForUrl(keyPrefix, url, kind = "image") {
  let ext = "";
  try {
    const parsed = new URL(url);
    ext = path.extname(parsed.pathname).toLowerCase();
    if (kind === "document" && !DOCUMENT_TYPE_BY_EXT[ext]) {
      ext =
        [...parsed.searchParams.values()]
          .map((value) => path.extname(value).toLowerCase())
          .find((valueExt) => DOCUMENT_TYPE_BY_EXT[valueExt]) || "";
    }
  } catch {
    // An address that does not parse keeps no extension and fails later as a source error.
  }
  const hash = createHash("sha1").update(url).digest("hex").slice(0, 20);
  const known = kind === "document" ? DOCUMENT_TYPE_BY_EXT[ext] : TYPE_BY_EXT[ext];
  return `${keyPrefix}${hash}${known ? ext : ""}`;
}

async function loadItems(manifest) {
  if (Array.isArray(manifest)) return manifest;
  if (manifest.items) return manifest.items;
  if (manifest.urls) {
    return manifest.urls.map((source) => ({
      key: keyForUrl(manifest.keyPrefix, source, manifest.kind),
      source,
    }));
  }
  if (manifest.catalog) {
    const root = await mkdtemp(path.join(tmpdir(), "r2-source-"));
    console.log(
      `Fetching ${manifest.catalog} of ${manifest.repo} at ${manifest.commit.slice(0, 7)}...`,
    );
    fetchFolder(manifest.repo, manifest.commit, manifest.catalog, root);
    return loadCatalog(path.join(root, manifest.catalog), manifest.keyPrefix);
  }
  if (manifest.folder) {
    let root = projectRoot;
    if (manifest.repo) {
      root = await mkdtemp(path.join(tmpdir(), "r2-source-"));
      console.log(
        `Fetching ${manifest.folder} of ${manifest.repo} at ${manifest.commit.slice(0, 7)}...`,
      );
      fetchFolder(manifest.repo, manifest.commit, manifest.folder, root);
    }
    const dir = path.join(root, manifest.folder);
    const where = manifest.repo
      ? `${manifest.repo}@${manifest.commit.slice(0, 7)}`
      : "this repository";
    return (await listImages(dir)).map((file) => {
      const relative = path.relative(dir, file).split(path.sep).join("/");
      return {
        key: `${manifest.keyPrefix}${relative}`,
        source: `${where}:${manifest.folder}/${relative}`,
        file,
      };
    });
  }
  throw new Error(`manifests/${MANIFEST}.json has no items, urls, catalog or folder.`);
}

async function main() {
  if (!/^[a-z0-9-]+$/.test(MANIFEST))
    throw new Error('Set MANIFEST to a list name, for example "music".');
  const manifest = JSON.parse(
    await readFile(path.join(here, "manifests", `${MANIFEST}.json`), "utf8"),
  );
  if (manifest.kind === "audio") {
    KIND = "audio";
    MAX_BYTES = 100 * MEGABYTE;
  }
  if (manifest.kind === "document") {
    KIND = "document";
    MAX_BYTES = 200 * MEGABYTE;
  }
  const seen = new Set();
  let items = (await loadItems(manifest)).filter(
    (item) => !seen.has(item.key) && seen.add(item.key),
  );
  const listed = items.length;
  if (LIMIT > 0) items = items.slice(0, LIMIT);
  // Sorting by key mixes the source hosts, so no single host gets all requests at once.
  items.sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));

  const [shard, shards] = (setting("SHARD") || "1/1").split("/").map(Number);
  if (!(shard >= 1 && shard <= shards)) throw new Error('SHARD must look like "2/3".');
  if (shards > 1) items = items.filter((_, index) => index % shards === shard - 1);
  const runName = shards > 1 ? `${MANIFEST}-${shard}-of-${shards}` : MANIFEST;
  if (items.length === 0) throw new Error(`The ${MANIFEST} list is empty.`);
  // Each shard gets an equal part of the size limit, so all of them together stay under it.
  const budgetBytes = MAX_GB > 0 ? (MAX_GB * 1024 * MEGABYTE) / shards : Infinity;

  const bucket = DRY_RUN ? null : await createBucketClient();
  const stored = new Set();
  if (bucket && !OVERWRITE) {
    const prefixes = new Set(items.map((item) => item.key.slice(0, item.key.indexOf("/") + 1)));
    try {
      for (const prefix of prefixes) for (const key of await bucket.list(prefix)) stored.add(key);
    } catch (error) {
      throw new Error(`Could not read the bucket. ${describeBucketError(error)}`);
    }
  }
  const todo = items.filter((item) => !stored.has(item.key));
  console.log(
    `${runName}: ${items.length} files${LIMIT > 0 ? ` (the first ${LIMIT} of ${listed}, split over ${shards})` : ""}, ` +
      `${items.length - todo.length} already in the bucket. ` +
      `${DRY_RUN ? "Dry run: checking" : "Copying"} ${todo.length}, ${CONCURRENCY} at a time.`,
  );

  const results = items
    .filter((item) => stored.has(item.key))
    .map(({ key, source }) => ({ key, source, status: "skipped" }));
  let bucketFailures = 0;
  let uploads = 0;
  let uploadedBytes = 0;
  let aborted = false;
  let overBudget = false;
  let next = 0;
  const started = Date.now();

  async function worker() {
    while (next < todo.length && !aborted && !overBudget) {
      const item = todo[next++];
      const result = { key: item.key, source: item.source };
      try {
        const { body, contentType, fileName } = await readImage(item);
        result.bytes = body.length;
        result.contentType = contentType;
        if (bucket) {
          try {
            await bucket.put(item.key, body, contentType, fileName);
          } catch (error) {
            // One more try: a single dropped connection should not fail the file.
            await sleep(1000);
            await bucket.put(item.key, body, contentType, fileName);
          }
          uploads++;
          uploadedBytes += body.length;
          if (uploadedBytes >= budgetBytes) overBudget = true;
          result.status = "uploaded";
        } else {
          result.status = "ok";
        }
      } catch (error) {
        if (error instanceof SourceError) {
          result.status = "source-failed";
          result.error = error.message;
        } else {
          result.status = "bucket-failed";
          result.error = describeBucketError(error);
          bucketFailures++;
          // Wrong keys or bucket name fail every file: stop instead of repeating it thousands of times.
          if (uploads === 0 && bucketFailures >= 5) aborted = true;
        }
        console.log(`[${result.status}] ${item.key} <- ${item.source} - ${result.error}`);
      }
      results.push(result);
      const done = results.length - stored.size;
      if (done % 500 === 0) {
        const minutes = ((Date.now() - started) / 60000).toFixed(1);
        console.log(`... ${done} of ${todo.length} handled after ${minutes} min`);
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, worker));

  const count = (status) => results.filter((r) => r.status === status).length;
  const totalBytes = results.reduce((sum, r) => sum + (r.bytes || 0), 0);
  const summary = {
    list: runName,
    total: items.length,
    uploaded: count("uploaded"),
    checked: count("ok"),
    alreadyInBucket: count("skipped"),
    sourceFailed: count("source-failed"),
    bucketFailed: count("bucket-failed"),
    notReached: items.length - results.length,
    megabytes: Number((totalBytes / 1024 / 1024).toFixed(1)),
    minutes: Number(((Date.now() - started) / 60000).toFixed(1)),
  };
  for (const result of results) if (PUBLIC_BASE) result.url = `${PUBLIC_BASE}/${result.key}`;
  results.sort((a, b) => (a.key < b.key ? -1 : 1));
  await mkdir(path.join(here, "reports"), { recursive: true });
  await writeFile(
    path.join(here, "reports", `${runName}.json`),
    JSON.stringify({ dryRun: DRY_RUN, summary, results }, null, 1),
  );

  console.log("\nSummary:", JSON.stringify(summary, null, 2));
  if (summary.sourceFailed > 0) {
    console.log("Files their current host no longer serves were left out; the report lists them.");
  }
  if (overBudget) {
    console.log(
      `Stopped at the size limit (MAX_GB=${MAX_GB}): ${summary.notReached} files were not reached. Run again to continue with the next batch.`,
    );
  }
  if (aborted) {
    throw new Error(
      "Cloudflare R2 rejected the first uploads. Check the R2_SECRET_ACCESS_KEY secret, the access key ID, the account ID and the bucket name.",
    );
  }
  if (summary.bucketFailed > 0) {
    throw new Error(
      `${summary.bucketFailed} files could not be written to R2. Run the workflow again to retry them.`,
    );
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(`\nMigration failed: ${error instanceof Error ? error.message : error}`);
    process.exit(1);
  });
}
