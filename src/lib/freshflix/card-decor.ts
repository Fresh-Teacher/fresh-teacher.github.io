// Server-side only (imported by movie-catalog): attaches catalog-derived card fields so
// browser components never need the bundled catalog JSON.
import { cardBadge, findLugandaStreams, findNonTranslatedStreams, getLugandaCardInfo, getLugandaThumbnail } from "./luganda-movies";
import type { MediaCardData, MediaDetail } from "./movie-catalog";
import type { StreamInfo } from "./luganda-shared";
import { preferredMovieStreams } from "./playback-source";

export function decorateCard<T extends MediaCardData>(m: T): T {
  if (m.badge) return m;
  const badge = cardBadge(m);
  const cardVj = m.kind === "movie"
    ? badge !== "non-translated" ? getLugandaCardInfo(m.title, m.year, m.lugandaVj).vj : null
    : m.id < 0 ? (m.lugandaVj ?? null) : null;
  const thumbnail = m.kind === "movie" ? getLugandaThumbnail(m.title, m.year) : null;
  return { ...m, badge, cardVj, ...(thumbnail ? { thumbnail } : {}) };
}

function isCard(v: Record<string, unknown>): v is MediaCardData {
  return typeof v["id"] === "number" && (v["kind"] === "movie" || v["kind"] === "tv") && typeof v["title"] === "string" && "poster" in v;
}

/** Decorates every card inside a catalog response (rows, hero, similar, search results). */
export function decorateDeep<T>(value: T): T {
  if (Array.isArray(value)) return value.map((v) => decorateDeep(v)) as T;
  if (!value || typeof value !== "object") return value;
  const obj = value as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) out[k] = k === "show" ? v : decorateDeep(v);
  return (isCard(out) ? decorateCard(out) : out) as T;
}

const trim = (list: { vj: string; href: string }[]): StreamInfo[] => preferredMovieStreams(list).map(({ vj, href }) => ({ vj, href }));

/** Playable releases for a detail page, matching the player's translated-then-original order. */
export function withStreams(d: MediaDetail): MediaDetail {
  const card = decorateCard(d);
  if (card.kind !== "movie") return { ...card, streams: [], streamsTranslated: true };
  const translated = card.badge !== "non-translated" ? findLugandaStreams(card.title, card.year) : [];
  if (translated.length) return { ...card, streams: trim(translated), streamsTranslated: true };
  return { ...card, streams: trim(findNonTranslatedStreams(card.title, card.year)), streamsTranslated: false };
}
