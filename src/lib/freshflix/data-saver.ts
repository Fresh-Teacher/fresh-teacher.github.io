/** Highest stream height played in low-data mode (~4 MB/min instead of ~25 MB/min at 1080p). */
export const DATA_SAVER_MAX_HEIGHT = 360;
/** Index of the best level at or under the cap, -1 (no cap) when off or when every level is larger. */
export function dataSaverLevelCap(levels: { height?: number }[], on: boolean): number {
  if (!on) return -1;
  let best = -1; let bestHeight = -1;
  levels.forEach((level, index) => { const h = level.height ?? 0; if (h > 0 && h <= DATA_SAVER_MAX_HEIGHT && h > bestHeight) { best = index; bestHeight = h; } });
  if (best >= 0) return best;
  let lowest = -1; let lowestHeight = Infinity;
  levels.forEach((level, index) => { const h = level.height ?? 0; if (h > 0 && h < lowestHeight) { lowest = index; lowestHeight = h; } });
  return lowest;
}
