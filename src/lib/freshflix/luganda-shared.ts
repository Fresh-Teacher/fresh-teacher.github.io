/**
 * Browser-safe catalog helpers. Nothing here may import the bundled catalog JSON:
 * cards and detail pages read the fields the server attaches (see card-decor.ts).
 */

/** Card label: translated releases, original-language releases (local IDs) or TMDB trailers. */
export type CardBadge = "translated" | "non-translated" | "trailer";

export type LugandaCardInfo = {
  translated: boolean;
  vj: string | null;
};

/** One playable release of a movie, trimmed to what the player needs. */
export type StreamInfo = { vj: string; href: string; /** Separate download address, when it differs from the player's. */ download?: string };

const BY_VJ_SUFFIX =
  /\s+by\s+(?:vj\s+)?(?:ice\s*p|junior|emmy|kevo|muba|jingo|kevin|mark|lance|ulio)\b.*$/i;
const PART_SUFFIX = /\s+part\s*(\d+)\s*$/i;

export function cleanLugandaTitle(title: string): string {
  return title.replace(BY_VJ_SUFFIX, "").replace(PART_SUFFIX, "").trim();
}

export function normalizeMovieTitle(title: string): string {
  return cleanLugandaTitle(title)
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function partNumber(title: string): string | null {
  return title.match(PART_SUFFIX)?.[1] ?? null;
}

export function vjSlug(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

/** Translator name without the "· Part N" label streams carry. */
export function baseVjName(vj: string): string {
  return vj.replace(/\s*·\s*Part\s*\d+$/i, "").trim();
}

export function translatorNames(streams: readonly { vj: string }[]) {
  return [...new Set(streams.map((s) => s.vj.split(" · Part ")[0] ?? s.vj))];
}

export function selectedStreamIndex(streams: readonly { vj: string }[], vj?: string) {
  return vj ? streams.findIndex((s) => vjSlug(s.vj) === vj || vjSlug(s.vj.split(" · Part ")[0] ?? s.vj) === vj) : -1;
}

type CardLike = { id: number; kind: string; lugandaVj?: string; badge?: CardBadge; cardVj?: string | null };

/** The server-computed badge; older saved cards (e.g. the watchlist) fall back to their own fields. */
export function badgeOf(m: CardLike): CardBadge {
  if (m.badge) return m.badge;
  if (m.lugandaVj || (m.kind === "tv" && m.id < 0)) return "translated";
  return m.id < 0 ? "non-translated" : "trailer";
}

/** The VJ shown on a card's thumbnail pill. */
export function cardVjOf(m: CardLike): string | null {
  if (m.cardVj !== undefined) return m.cardVj;
  const vj = m.lugandaVj ? baseVjName(m.lugandaVj) : "";
  return vj && vj !== "Luganda Translated" ? vj : null;
}
