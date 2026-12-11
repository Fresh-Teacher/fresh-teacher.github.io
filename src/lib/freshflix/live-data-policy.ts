export type StreamLevel = { height: number; bitrate: number };
export const LOW_DATA_HEIGHT = 480;

/** Cap at 480p; if unavailable, use the broadcaster's smallest rendition. */
export function lowDataLevel(levels: readonly StreamLevel[]) {
  if (!levels.length) return -1;
  const indexed = levels.map((level, index) => ({ ...level, index }));
  const eligible = indexed.filter(level => level.height > 0 && level.height <= LOW_DATA_HEIGHT);
  const pool = eligible.length ? eligible : indexed;
  pool.sort((a, b) => eligible.length ? b.height - a.height || a.bitrate - b.bitrate : a.bitrate - b.bitrate);
  return pool[0]?.index ?? -1;
}

export function estimatedMbPerMinute(bitrate: number) {
  return Math.round(bitrate * 60 / 8 / 1_000_000 * 10) / 10;
}