/** Shared public media host; catalog files and playback URLs remain bundled. */
export const REMOTE_ASSET_BASE = "https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public";

export function toRemoteAssetUrl(path: string): string {
  if (!/^\/local-media\/[a-zA-Z0-9/._-]+$/.test(path) || path.includes("..")) return path;
  return `${REMOTE_ASSET_BASE}${path}`;
}