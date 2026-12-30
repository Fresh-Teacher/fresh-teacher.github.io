/** Resumable movie uploads.
 *
 * R2 multipart sessions stay valid on the server until they are completed or
 * aborted (R2 cleans abandoned sessions up after about 7 days). The Workers R2
 * binding cannot list the parts of a session, so the browser keeps the session
 * ID and every confirmed part's ETag in localStorage. Selecting the same file
 * again for the same title continues from the last confirmed part instead of
 * sending the whole movie again. */
import type { UploadedPart } from "./parallel-upload";

export type SavedUpload = {
  version: 1;
  key: string;
  uploadId: string;
  partBytes: number;
  fileBytes: number;
  parts: UploadedPart[];
  startedAt: number;
};

const PREFIX = "fresh-upload-resume:";
// Stay safely inside R2's ~7 day lifetime for unfinished multipart uploads.
export const RESUME_MAX_AGE_MS = 6 * 24 * 60 * 60 * 1000;

type FileIdentity = { name: string; size: number; lastModified: number };
type KeyValueStore = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function uploadFingerprint(titleId: string, quality: string, file: FileIdentity): string {
  return `${PREFIX}${titleId}|${quality || "original"}|${file.size}|${file.lastModified}|${file.name}`;
}

function store(): KeyValueStore | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

export function loadUpload(
  fingerprint: string,
  fileBytes: number,
  now = Date.now(),
  storage = store(),
): SavedUpload | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(fingerprint);
    if (!raw) return null;
    const saved = JSON.parse(raw) as SavedUpload;
    const valid =
      saved &&
      saved.version === 1 &&
      typeof saved.key === "string" &&
      saved.key &&
      typeof saved.uploadId === "string" &&
      saved.uploadId &&
      Number.isSafeInteger(saved.partBytes) &&
      saved.partBytes > 0 &&
      saved.fileBytes === fileBytes &&
      Array.isArray(saved.parts) &&
      saved.parts.every(
        (p) =>
          p &&
          Number.isInteger(p.partNumber) &&
          p.partNumber > 0 &&
          typeof p.etag === "string" &&
          p.etag,
      ) &&
      now - saved.startedAt < RESUME_MAX_AGE_MS;
    if (!valid) {
      storage.removeItem(fingerprint);
      return null;
    }
    return saved;
  } catch {
    try {
      storage.removeItem(fingerprint);
    } catch {
      /* ignore */
    }
    return null;
  }
}

export function saveUpload(fingerprint: string, saved: SavedUpload, storage = store()): void {
  try {
    storage?.setItem(fingerprint, JSON.stringify(saved));
  } catch {
    /* storage full or blocked: upload still works, just not resumable */
  }
}

export function clearUpload(fingerprint: string, storage = store()): void {
  try {
    storage?.removeItem(fingerprint);
  } catch {
    /* ignore */
  }
}

/** Remove expired resume records left by abandoned uploads. */
export function pruneUploads(
  now = Date.now(),
  storage:
    (KeyValueStore & { length: number; key(i: number): string | null }) | null = store() as never,
): void {
  if (!storage) return;
  try {
    for (let i = storage.length - 1; i >= 0; i--) {
      const key = storage.key(i);
      if (!key?.startsWith(PREFIX)) continue;
      try {
        const saved = JSON.parse(storage.getItem(key) || "null") as SavedUpload | null;
        if (!saved || now - saved.startedAt >= RESUME_MAX_AGE_MS) storage.removeItem(key);
      } catch {
        storage.removeItem(key);
      }
    }
  } catch {
    /* ignore */
  }
}
