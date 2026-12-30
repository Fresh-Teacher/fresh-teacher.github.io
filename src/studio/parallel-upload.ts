/** R2 multipart uploads accept independent parts concurrently. Keep the
 * outstanding request count bounded so mobile devices aren't overwhelmed. */
export type UploadedPart = { partNumber: number; etag: string };
export type UploadProgress = {
  percent: number;
  uploadedBytes: number;
  totalBytes: number;
  speedMiB: number;
  etaSeconds: number;
  completedParts: number;
  totalParts: number;
};

export async function uploadPartsInParallel(
  file: Blob,
  partBytes: number,
  concurrency: number,
  sendPart: (partNumber: number, part: Blob) => Promise<UploadedPart>,
  onProgress: (progress: UploadProgress) => void,
  alreadyUploaded: UploadedPart[] = [],
): Promise<UploadedPart[]> {
  if (!Number.isSafeInteger(partBytes) || partBytes <= 0 || file.size <= 0)
    throw Error("Invalid upload size");
  const count = Math.ceil(file.size / partBytes);
  const uploaded = new Array<UploadedPart>(count);
  // Resume support: parts confirmed in an earlier attempt are not sent again.
  let resumedBytes = 0,
    resumedParts = 0;
  for (const part of alreadyUploaded) {
    const index = part?.partNumber - 1;
    if (!Number.isInteger(index) || index < 0 || index >= count || !part.etag || uploaded[index])
      continue;
    uploaded[index] = { partNumber: part.partNumber, etag: part.etag };
    resumedParts++;
    resumedBytes += Math.min(file.size, (index + 1) * partBytes) - index * partBytes;
  }
  const pending = Array.from({ length: count }, (_, i) => i).filter((i) => !uploaded[i]);
  const started = Date.now();
  let next = 0,
    confirmed = resumedBytes,
    sentThisSession = 0,
    finished = resumedParts,
    failure: unknown = null;
  const report = () => {
    const seconds = Math.max(0.25, (Date.now() - started) / 1000);
    const bytesPerSecond = sentThisSession / seconds;
    onProgress({
      percent: Math.min(100, Math.floor((confirmed / file.size) * 100)),
      uploadedBytes: confirmed,
      totalBytes: file.size,
      speedMiB: bytesPerSecond / (1024 * 1024),
      etaSeconds: Math.max(0, Math.ceil((file.size - confirmed) / Math.max(1, bytesPerSecond))),
      completedParts: finished,
      totalParts: count,
    });
  };
  if (resumedParts) report();
  async function worker() {
    while (!failure) {
      const slot = next++;
      if (slot >= pending.length) return;
      const index = pending[slot]!;
      const start = index * partBytes;
      const end = Math.min(file.size, start + partBytes);
      try {
        const result = await sendPart(index + 1, file.slice(start, end));
        if (result.partNumber !== index + 1 || !result.etag)
          throw Error("Storage confirmed an unexpected video part");
        uploaded[index] = result;
        finished++;
        confirmed += end - start;
        sentThisSession += end - start;
        report();
      } catch (error) {
        failure = error;
        return;
      }
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(pending.length, Math.max(1, Math.floor(concurrency))) }, () =>
      worker(),
    ),
  );
  if (failure) throw failure;
  if (finished !== count) throw Error("Movie upload did not finish");
  return uploaded;
}
