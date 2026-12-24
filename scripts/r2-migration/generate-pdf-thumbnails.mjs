// Renders page one of each PDF in manifests/pdf-thumbnails.json and stores a WebP cover.
// Runs only in GitHub Actions; PDFs come from the public fresh-documents R2 bucket.
import { execFile } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const here = path.dirname(fileURLToPath(import.meta.url));
const setting = (name) => (process.env[name] || "").trim();
const CLASS_FILTER = setting("CLASS_FILTER") || "all";
const DRY_RUN = setting("DRY_RUN") === "true";
const OVERWRITE = setting("OVERWRITE") === "true";
const CONCURRENCY = Math.max(1, Number(setting("CONCURRENCY")) || 4);
const TIMEOUT_MS = Math.max(1000, Number(setting("FETCH_TIMEOUT_MS")) || 60_000);
const RENDER_TIMEOUT_MS = Math.max(1000, Number(setting("RENDER_TIMEOUT_MS")) || 45_000);
const ATTEMPTS = Math.max(1, Number(setting("FETCH_ATTEMPTS")) || 3);
const LIMIT = Math.max(0, Math.floor(Number(setting("LIMIT")) || 0));
const WIDTH = Math.max(100, Math.floor(Number(setting("WIDTH")) || 400));
const QUALITY = Math.min(100, Math.max(1, Number(setting("QUALITY")) || 80));
const MAX_PDF_BYTES = Math.max(1, Number(setting("MAX_PDF_MB")) || 200) * 1024 * 1024;
const PUBLIC_BASE = setting("R2_PUBLIC_BASE_URL").replace(/\/+$/, "");

export const CLASS_GROUPS = {
  "all-nursery": new Set(["baby", "middle", "top", "nursery"]),
  "all-primary": new Set(["p1", "p2", "p3", "p4", "p5", "p6", "p7"]),
  "all-olevel": new Set(["s1", "s2", "s3", "s4"]),
  "all-alevel": new Set(["s5", "s6"]),
  "all-general": new Set([
    "nursery",
    "primary-general",
    "olevel-general",
    "alevel-general",
    "tertiary",
    "general",
  ]),
};

export function filterByClass(items, filter) {
  if (filter === "all") return items;
  const group = CLASS_GROUPS[filter];
  if (group) return items.filter((item) => group.has(item.class));
  if (!/^(?:baby|middle|top|p[1-7]|s[1-6])$/.test(filter)) {
    throw new Error(
      `Unknown CLASS_FILTER "${filter}". Use all, a class such as p7, or a group such as all-primary.`,
    );
  }
  return items.filter((item) => item.class === filter);
}

export function shardItems(items, shardSetting) {
  const match = /^(\d+)\/(\d+)$/.exec(shardSetting);
  if (!match) throw new Error('SHARD must look like "2/8".');
  const shard = Number(match[1]);
  const shards = Number(match[2]);
  if (!(shard >= 1 && shard <= shards)) throw new Error('SHARD must look like "2/8".');
  return items.filter((_, index) => index % shards === shard - 1);
}

class SourceError extends Error {}
class RenderError extends Error {}
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Render with Poppler, then compress with libwebp; no browser or external rendering service. */
export async function renderPdfThumbnail(pdf, { width = WIDTH, quality = QUALITY } = {}) {
  if (pdf.length === 0) throw new RenderError("PDF is empty");
  if (pdf.length > MAX_PDF_BYTES) throw new RenderError("PDF is larger than the configured limit");
  if (pdf.subarray(0, 5).toString("latin1") !== "%PDF-") {
    throw new RenderError("stored object is not a PDF");
  }
  const folder = await mkdtemp(path.join(tmpdir(), "pdf-cover-"));
  try {
    const input = path.join(folder, "document.pdf");
    const output = path.join(folder, "cover");
    const webp = path.join(folder, "cover.webp");
    await writeFile(input, pdf);
    await execFileAsync(
      "pdftoppm",
      ["-f", "1", "-l", "1", "-singlefile", "-scale-to-x", String(width), "-scale-to-y", "-1", "-png", input, output],
      { timeout: RENDER_TIMEOUT_MS, maxBuffer: 5 * 1024 * 1024 },
    ).catch((error) => {
      throw new RenderError(`page one could not be rendered: ${error.message.split("\n")[0]}`);
    });
    await execFileAsync("cwebp", ["-quiet", "-q", String(quality), "-mt", `${output}.png`, "-o", webp], {
      timeout: RENDER_TIMEOUT_MS,
      maxBuffer: 1024 * 1024,
    }).catch((error) => {
      throw new RenderError(`WebP compression failed: ${error.message.split("\n")[0]}`);
    });
    const image = await readFile(webp);
    if (image.length < 20 || image.subarray(0, 4).toString("latin1") !== "RIFF" || image.subarray(8, 12).toString("latin1") !== "WEBP") {
      throw new RenderError("renderer did not produce a valid WebP image");
    }
    return image;
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}

async function readPdf(source) {
  let lastError;
  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    try {
      const response = await fetch(source, {
        redirect: "follow",
        signal: AbortSignal.timeout(TIMEOUT_MS),
        headers: { Accept: "application/pdf", "User-Agent": "FreshTeacher-PDF-Covers/1.0" },
      });
      if (!response.ok) {
        lastError = new SourceError(`stored PDF answered HTTP ${response.status}`);
        if (response.status < 500 && response.status !== 429 && response.status !== 408) throw lastError;
      } else {
        const length = Number(response.headers.get("content-length") || 0);
        if (length > MAX_PDF_BYTES) throw new SourceError("PDF is larger than the configured limit");
        const body = Buffer.from(await response.arrayBuffer());
        if (body.length > MAX_PDF_BYTES) throw new SourceError("PDF is larger than the configured limit");
        if (body.subarray(0, 5).toString("latin1") !== "%PDF-") {
          throw new SourceError("stored object is not a PDF");
        }
        return body;
      }
    } catch (error) {
      if (error instanceof SourceError && !/HTTP (5\d\d|429|408)/.test(error.message)) throw error;
      lastError = error;
    }
    if (attempt < ATTEMPTS) await sleep(1000 * attempt);
  }
  throw new SourceError(lastError?.message || "stored PDF could not be read");
}

function describeBucketError(error) {
  const status = error?.$metadata?.httpStatusCode;
  const name = error?.name && error.name !== "Unknown" ? error.name : "";
  const hint = status === 403 ? " (check the thumbnail bucket token and its matching secret)" : "";
  return `R2 answered ${status ? `HTTP ${status}` : "with no status"} ${name || error?.message || ""}${hint}`.trim();
}

async function createBucketClient() {
  const names = ["R2_ACCOUNT_ID", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY", "R2_BUCKET_NAME"];
  const missing = names.filter((name) => !setting(name));
  if (missing.length) throw new Error(`Missing settings: ${missing.join(", ")}.`);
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
    async list(Prefix) {
      const keys = [];
      let ContinuationToken;
      do {
        const page = await client.send(new ListObjectsV2Command({ Bucket, Prefix, ContinuationToken }));
        for (const object of page.Contents || []) keys.push(object.Key);
        ContinuationToken = page.IsTruncated ? page.NextContinuationToken : undefined;
      } while (ContinuationToken);
      return keys;
    },
    async put(Key, Body) {
      await client.send(
        new PutObjectCommand({
          Bucket,
          Key,
          Body,
          ContentType: "image/webp",
          CacheControl: "public, max-age=31536000, immutable",
        }),
      );
    },
  };
}

async function main() {
  const manifest = JSON.parse(await readFile(path.join(here, "manifests", "pdf-thumbnails.json"), "utf8"));
  if (manifest.kind !== "pdf-thumbnail" || !Array.isArray(manifest.items)) {
    throw new Error("manifests/pdf-thumbnails.json is not a PDF cover list.");
  }
  const selected = filterByClass(manifest.items, CLASS_FILTER);
  const limited = LIMIT > 0 ? selected.slice(0, LIMIT) : selected;
  const items = shardItems(limited, setting("SHARD") || "1/1");
  if (!items.length) { console.log(`No ${CLASS_FILTER} PDFs assigned to this shard; nothing to do.`); return; }

  const bucket = DRY_RUN ? null : await createBucketClient();
  const stored = new Set();
  if (bucket && !OVERWRITE) {
    try {
      for (const key of await bucket.list("thumbs/")) stored.add(key);
    } catch (error) {
      throw new Error(`Could not read the thumbnail bucket. ${describeBucketError(error)}`);
    }
  }
  const todo = items.filter((item) => !stored.has(item.key));
  const alreadyStored = items.length - todo.length;
  console.log(
    `PDF covers ${CLASS_FILTER}: ${items.length} in this shard, ${items.length - todo.length} already stored. ` +
      `${DRY_RUN ? "Checking" : "Rendering"} ${todo.length}, ${CONCURRENCY} at a time.`,
  );

  const results = items
    .filter((item) => stored.has(item.key))
    .map(({ key, source, class: className }) => ({ key, source, class: className, status: "skipped" }));
  let next = 0;
  let bucketFailures = 0;
  let aborted = false;
  const started = Date.now();

  async function worker() {
    while (next < todo.length && !aborted) {
      const item = todo[next++];
      const result = { key: item.key, source: item.source, class: item.class };
      try {
        const pdf = await readPdf(item.source);
        const image = await renderPdfThumbnail(pdf);
        result.bytes = image.length;
        if (bucket) {
          try {
            await bucket.put(item.key, image);
          } catch {
            await sleep(1000);
            await bucket.put(item.key, image);
          }
          result.status = "uploaded";
        } else {
          result.status = "ok";
        }
      } catch (error) {
        if (error instanceof SourceError || error instanceof RenderError) {
          result.status = error instanceof SourceError ? "source-failed" : "render-failed";
          result.error = error.message;
        } else {
          result.status = "bucket-failed";
          result.error = describeBucketError(error);
          bucketFailures++;
          if (bucketFailures >= 5 && !results.some((entry) => entry.status === "uploaded")) aborted = true;
        }
        console.log(`[${result.status}] ${item.key} (${item.class}) - ${result.error}`);
      }
      results.push(result);
      const done = results.length - alreadyStored;
      if (done % 250 === 0) {
        console.log(`... ${done} of ${todo.length} handled after ${((Date.now() - started) / 60000).toFixed(1)} min`);
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  const count = (status) => results.filter((result) => result.status === status).length;
  const bytes = results.reduce((sum, result) => sum + (result.bytes || 0), 0);
  const runName = `pdf-thumbnails-${CLASS_FILTER}-${setting("SHARD") || "1/1"}`.replaceAll("/", "-of-");
  const summary = {
    list: runName,
    class: CLASS_FILTER,
    total: items.length,
    uploaded: count("uploaded"),
    checked: count("ok"),
    alreadyInBucket: count("skipped"),
    sourceFailed: count("source-failed"),
    renderFailed: count("render-failed"),
    bucketFailed: count("bucket-failed"),
    notReached: items.length - results.length,
    webpKilobytes: Number((bytes / 1024).toFixed(1)),
    minutes: Number(((Date.now() - started) / 60000).toFixed(1)),
  };
  if (PUBLIC_BASE) for (const result of results) result.url = `${PUBLIC_BASE}/${result.key}`;
  results.sort((a, b) => a.key.localeCompare(b.key));
  await mkdir(path.join(here, "reports"), { recursive: true });
  await writeFile(path.join(here, "reports", `${runName}.json`), JSON.stringify({ dryRun: DRY_RUN, summary, results }, null, 1));
  console.log("\nSummary:", JSON.stringify(summary, null, 2));
  if (summary.sourceFailed || summary.renderFailed) {
    console.log("Unavailable or unreadable PDFs keep their file-type icons; the report lists them.");
  }
  if (aborted || summary.bucketFailed) {
    throw new Error("Some covers could not be written to R2. Check the thumbnail bucket credentials and rerun.");
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(`\nPDF cover generation failed: ${error instanceof Error ? error.message : error}`);
    process.exit(1);
  });
}
