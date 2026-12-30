// Browser-safe series types and episode helpers; no catalog JSON here.

/** `template` overrides the series template for this season; its `{n}` is the episode within the season. */
export type SeriesSeason = { season: number; episodes: number; template?: string; urls?: string[]; downloads?: string[]; label?: string };
export type LugandaSeries = {
  title: string;
  vj: string;
  slug: string;
  thumbnail: string | null;
  /** Episode URL with `{n}` for the running episode number across all seasons. */
  template: string;
  seasons: SeriesSeason[];
};

/** Episodes are numbered continuously across seasons on the source server. */
export function episodeNumber(entry: Pick<LugandaSeries, "seasons">, seasonIndex: number, episode: number): number {
  let n = 0;
  for (let i = 0; i < seasonIndex && i < entry.seasons.length; i++) n += entry.seasons[i]?.episodes ?? 0;
  return n + episode;
}

export function episodeUrl(entry: Pick<LugandaSeries, "seasons" | "template">, seasonIndex: number, episode: number): string {
  const season = entry.seasons[seasonIndex];
  if (!season || episode < 1 || episode > season.episodes) return "";
  if (season.urls) return season.urls[episode - 1] ?? "";
  const own = season.template;
  if (own) return own.replace("{n}", String(episode));
  return entry.template.replace("{n}", String(episodeNumber(entry, seasonIndex, episode)));
}

export function totalEpisodes(entry: Pick<LugandaSeries, "seasons">): number {
  return entry.seasons.reduce((n, s) => n + s.episodes, 0);
}
