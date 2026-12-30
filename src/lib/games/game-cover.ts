import config from "@/data/cloudflare-game-covers.json";

// Matches the existing thumbnails bucket, without pulling hashing/catalog code into cards.
export const GAME_COVER_BASE = "https://pub-7b75faf17883423fb426cb533f205a42.r2.dev";
const PROVIDER_COVER = /^https:\/\/img\.gamemonetize\.com\/([a-zA-Z0-9_-]+)\/512x384\.jpg$/;

export function gameCoverSources(thumbnail: string | null | undefined): string[] {
  if (!thumbnail) return [];
  const id = PROVIDER_COVER.exec(thumbnail)?.[1];
  return config.stored && id
    ? [`${GAME_COVER_BASE}/games/covers/${id}.webp`, thumbnail]
    : [thumbnail];
}