/** Owner movie upload to private R2 storage: resumable, parallel, offline-tolerant.
 * Moved unchanged out of studio-client.tsx so it can be tested in a real browser. */
import { uploadPartsInParallel, type UploadProgress } from "./parallel-upload";
import {
  clearUpload,
  loadUpload,
  pruneUploads,
  saveUpload,
  uploadFingerprint,
} from "./upload-resume";

export type MovieUploadDeps = {
  api: <T>(url: string, body?: unknown) => Promise<T>;
  notify: (message: string) => void;
  renewOwnerSession: () => Promise<boolean>;
};

// Long movie uploads on phones: keep the screen awake, warn before the tab is
// closed, and pause (instead of failing) while the device is offline.
type WakeLockHandle = { release: () => Promise<void> };
export async function startUploadGuard(): Promise<() => void> {
  const warn = (event: BeforeUnloadEvent) => {
    event.preventDefault();
    event.returnValue = "A movie upload is in progress.";
  };
  window.addEventListener("beforeunload", warn);
  let lock: WakeLockHandle | null = null;
  const wake = (
    navigator as Navigator & { wakeLock?: { request: (type: "screen") => Promise<WakeLockHandle> } }
  ).wakeLock;
  const acquire = async () => {
    try {
      lock = (await wake?.request("screen")) || null;
    } catch {
      lock = null;
    }
  };
  // Browsers drop the wake lock when the tab is hidden; take it again on return.
  const regain = () => {
    if (document.visibilityState === "visible") void acquire();
  };
  await acquire();
  document.addEventListener("visibilitychange", regain);
  return () => {
    window.removeEventListener("beforeunload", warn);
    document.removeEventListener("visibilitychange", regain);
    void lock?.release().catch(() => {});
  };
}
export function waitUntilOnline(): Promise<void> {
  if (typeof navigator === "undefined" || navigator.onLine) return Promise.resolve();
  return new Promise((resolve) =>
    window.addEventListener("online", () => resolve(), { once: true }),
  );
}

/** Movie files the Studio accepts: the formats every phone and browser can play. */
export const MOVIE_FILE_PATTERN = /\.(mp4|m4v|webm)$/i;
export const MOVIE_FILE_ACCEPT = "video/mp4,video/webm,.mp4,.m4v,.webm";
export function movieContentType(file: File): string {
  // Browsers sometimes report an empty or odd type, so the file extension decides.
  const ext = (file.name.match(/\.([a-z0-9]+)$/i)?.[1] || "").toLowerCase();
  const byExt: Record<string, string> = { mp4: "video/mp4", m4v: "video/mp4", webm: "video/webm" };
  if (byExt[ext]) return byExt[ext];
  return "";
}

export async function uploadMovieFile(
  { api, notify, renewOwnerSession }: MovieUploadDeps,
  file: File,
  quality: string,
  onProgress: (progress: number) => void,
  titleId: string,
  onStats?: (stats: UploadProgress) => void,
): Promise<{
  videoUid: string;
  quality: string | null;
  converting?: boolean;
  computer?: string | null;
  processingJob?: string | null;
}> {
  if (!titleId) throw Error("Save the movie before uploading");
  if (file.size > 20_000_000_000) throw Error("Video is above 20 GB");
  const contentType = movieContentType(file);
  if (!contentType)
    throw Error("Select an MP4 or WebM movie. MKV, MOV and AVI must be saved as MP4 first");
  pruneUploads();
  const releaseGuard = await startUploadGuard();
  try {
    const fingerprint = uploadFingerprint(titleId, quality, file);
    const connection = (
      navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }
    ).connection;
    // Parts in flight at once. Fast connections (Wi-Fi, 4G/5G) use 8 to fill the whole upload line;
    // the site is served over HTTP/2-3, so they share one connection. Slow or data-saver connections use fewer.
    const concurrency =
      connection?.saveData ||
      connection?.effectiveType === "2g" ||
      connection?.effectiveType === "slow-2g"
        ? 1
        : connection?.effectiveType === "3g"
          ? 3
          : 8;
    // Resume an unfinished upload of this exact file for this title, if one exists.
    for (let round = 1; round <= 2; round++) {
      let saved = round === 1 ? loadUpload(fingerprint, file.size) : null;
      if (!saved) {
        clearUpload(fingerprint);
        const started = await api<{ key: string; uploadId: string; partBytes: number }>(
          "/api/studio/upload",
          { action: "start", titleId, fileBytes: file.size, contentType, quality },
        );
        saved = {
          version: 1,
          key: started.key,
          uploadId: started.uploadId,
          partBytes: started.partBytes,
          fileBytes: file.size,
          parts: [],
          startedAt: Date.now(),
        };
        saveUpload(fingerprint, saved);
      } else if (saved.parts.length) {
        notify(
          `Resuming upload: ${saved.parts.length} of ${Math.ceil(file.size / saved.partBytes)} parts were already sent.`,
        );
      }
      const session = saved;
      onStats?.({
        percent: 0,
        uploadedBytes: 0,
        totalBytes: file.size,
        speedMiB: 0,
        etaSeconds: 0,
        completedParts: 0,
        totalParts: Math.ceil(file.size / session.partBytes),
      });
      try {
        const completed = await uploadPartsInParallel(
          file,
          session.partBytes,
          concurrency,
          async (partNumber, part) => {
            const query = new URLSearchParams({ titleId, part: String(partNumber) });
            for (let attempt = 1; attempt <= 6; attempt++) {
              try {
                const res = await fetch("/api/studio/upload?" + query.toString(), {
                  method: "PUT",
                  headers: {
                    "Content-Type": "application/octet-stream",
                    "X-Studio-Upload-Key": session.key,
                    "X-Studio-Upload-Id": session.uploadId,
                  },
                  body: part,
                });
                const body: any = await res.json().catch(() => ({}));
                if (!res.ok) {
                  const error = Error(body.error || "Upload part failed") as Error & {
                    permanent?: boolean;
                    expired?: boolean;
                  };
                  if (res.status === 410) error.expired = true;
                  // An expired owner cookie is renewable: refresh it and retry this part.
                  if (res.status === 403 && attempt < 6 && (await renewOwnerSession())) throw error;
                  if (res.status < 500 && res.status !== 429) error.permanent = true;
                  throw error;
                }
                if (body.partNumber !== partNumber || !body.etag)
                  throw Error("Invalid upload acknowledgement");
                // Record each confirmed part immediately so a closed tab loses at most the parts in flight.
                session.parts = [
                  ...session.parts.filter((p) => p.partNumber !== partNumber),
                  { partNumber, etag: body.etag },
                ];
                saveUpload(fingerprint, session);
                return body as { partNumber: number; etag: string };
              } catch (e) {
                if ((e as Error & { permanent?: boolean }).permanent) throw e;
                if (!navigator.onLine) {
                  notify(
                    "Connection lost — the upload will continue automatically when you are back online.",
                  );
                  await waitUntilOnline();
                  attempt--;
                  continue;
                }
                if (attempt === 6)
                  throw Error(
                    "Network interrupted. Your draft and every finished part are saved — select the same file again to continue where it stopped.",
                  );
                await new Promise((resolve) =>
                  setTimeout(resolve, Math.min(15000, 1000 * 2 ** (attempt - 1))),
                );
              }
            }
            throw Error("Video part could not be uploaded");
          },
          (stats) => {
            onProgress(stats.percent);
            onStats?.(stats);
          },
          session.parts,
        );
        const result = await api<{
          videoUid: string;
          quality: string | null;
          converting?: boolean;
          computer?: string | null;
          processingJob?: string | null;
        }>("/api/studio/upload", {
          action: "finish",
          titleId,
          key: session.key,
          uploadId: session.uploadId,
          fileBytes: file.size,
          parts: completed,
          fileName: file.name,
        });
        clearUpload(fingerprint);
        return result;
      } catch (e) {
        const expired =
          (e as Error & { expired?: boolean }).expired ||
          /NoSuchUpload|size does not match|incomplete or out of order|Invalid storage upload session|Invalid movie upload key/i.test(
            (e as Error).message || "",
          );
        // A storage session that no longer exists cannot be resumed: start a clean one once.
        if (expired && round === 1) {
          clearUpload(fingerprint);
          notify("The earlier upload session expired. Starting a fresh upload.");
          continue;
        }
        if (expired) clearUpload(fingerprint);
        throw e;
      }
    }
    throw Error("Movie upload could not be started");
  } finally {
    releaseGuard();
  }
}
