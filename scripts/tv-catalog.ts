export interface TvDirectoryChannel { id: string; name: string; country: string; categories: string[]; website?: string | null }
export interface TvDirectoryStream { channel: string | null; feed?: string | null; title: string; url: string; labels?: string[]; user_agent?: string | null; referrer?: string | null }
export interface TvDirectoryLogo { channel: string; url: string; in_use?: boolean }
export interface TvDirectoryFeed { channel: string; id: string; languages: string[] }
export type TvRow = [string, string, string, string, string, string, string, string[], boolean];

export function buildTvSnapshot(channels: TvDirectoryChannel[], streams: TvDirectoryStream[], countries: { code: string }[], logos: TvDirectoryLogo[], feeds: TvDirectoryFeed[], languages: { code: string; name: string }[], presets: { streamUrl: string }[]) {
  const byId = new Map(channels.map(channel => [channel.id, channel]));
  const codes = new Set(countries.map(country => country.code));
  const languageNames = new Map(languages.map(language => [language.code, language.name]));
  const feedLanguages = new Map(feeds.map(feed => [`${feed.channel}:${feed.id}`, feed.languages]));
  const artwork = new Map<string, string>();
  for (const logo of logos) if (logo.url.startsWith('https://') && (!artwork.has(logo.channel) || logo.in_use)) artwork.set(logo.channel, logo.url);
  const normalize = (value: string) => { try { const url = new URL(value); url.hash = ''; return url.toString(); } catch { return value; } };
  const seen = new Set(presets.map(preset => `UG:${normalize(preset.streamUrl)}`));
  const excluded = { incompatibleStream: 0, missingCountry: 0, duplicate: 0 };
  const rows: TvRow[] = [];
  for (const [index, stream] of streams.entries()) {
    if (!/^https:\/\//i.test(stream.url) || !/\.m3u8(?:[?#]|$)/i.test(stream.url) || stream.referrer || stream.user_agent) { excluded.incompatibleStream++; continue; }
    const channel = stream.channel ? byId.get(stream.channel) : undefined;
    if (!channel || !codes.has(channel.country)) { excluded.missingCountry++; continue; }
    const key = `${channel.country}:${normalize(stream.url)}`;
    if (seen.has(key)) { excluded.duplicate++; continue; }
    seen.add(key);
    const language = (feedLanguages.get(`${channel.id}:${stream.feed ?? ''}`) ?? []).map(code => languageNames.get(code) ?? code).join(' & ');
    rows.push([`iptv-${channel.id}-${index}`, channel.name, stream.url, artwork.get(channel.id) ?? '', channel.website ?? '', channel.country, language, channel.categories.length ? channel.categories : ['general'], (stream.labels ?? []).includes('Not 24/7')]);
  }
  rows.sort((a, b) => a[1].localeCompare(b[1]) || a[0].localeCompare(b[0]));
  return { rows, excluded };
}