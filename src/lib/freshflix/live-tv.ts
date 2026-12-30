import liveStatus from '@/data/live-status.json';
import { rankByName } from '@/lib/live/rank';
import internationalCatalog from './tv-home-snapshot.json';
import countryCounts from './tv-country-counts.json';
import catalogInfo from './tv-catalog-info.json';
import { continentOf, continents, type Continent } from '@/lib/live/continents';

export const liveTvRegions = ['Central', 'Western', 'Northern'] as const;
export const liveTvCategories = [...new Set(['General', 'Entertainment', 'Faith', ...catalogInfo.categories.filter(category => category.id !== 'xxx').map(category => category.id === 'religious' ? 'Faith' : category.name)])].sort();
export const liveTvCountries = catalogInfo.countries.slice().sort((a, b) => a.name.localeCompare(b.name));
export const liveTvCatalogMetadata = catalogInfo.metadata;

export type LiveTvRegion = string;
export type LiveTvCategory = string;

export interface LiveTvChannel {
  id: string;
  name: string;
  streamUrl: string;
  logo: string;
  website: string;
  region: LiveTvRegion;
  city: string;
  language: string;
  category: LiveTvCategory;
  schedule: 'continuous' | 'scheduled';
  country: string;
  countryCode: string;
  categories: string[];
}

// Public broadcaster feeds listed by iptv-org, cross-checked against LugaFlix's
// public station directory. Check child playlists and video segments with an
// Origin header, not just a master playlist. Availability remains broadcaster-owned.
const ugandaPresets: Omit<LiveTvChannel, 'country' | 'countryCode' | 'categories'>[] = [
  { id: 'bukedde-tv-1', name: 'Bukedde TV 1', streamUrl: 'https://stream.hydeinnovations.com/bukedde1flussonic/index.m3u8', logo: 'https://i.imgur.com/HFq5QlJ.png', website: 'https://www.bukedde.co.ug/', region: 'Central', city: 'Kampala', language: 'Luganda', category: 'General', schedule: 'continuous' },
  { id: 'bukedde-tv-2', name: 'Bukedde TV 2', streamUrl: 'https://stream.hydeinnovations.com/bukedde2flussonic/index.m3u8', logo: 'https://i.imgur.com/ukwPZeY.png', website: 'https://www.bukedde.co.ug/', region: 'Central', city: 'Kampala', language: 'Luganda', category: 'General', schedule: 'scheduled' },
  { id: 'tv-west', name: 'TV West', streamUrl: 'https://stream.hydeinnovations.com/tvwest-flussonic/index.m3u8', logo: 'https://i.imgur.com/EiJzkIz.png', website: 'https://tvwest.co.ug/', region: 'Western', city: 'Mbarara', language: 'Runyankore & Rukiga', category: 'General', schedule: 'continuous' },
  { id: 'wan-luo-tv', name: 'Wan Luo TV', streamUrl: 'https://stream.hydeinnovations.com/luotv-flussonic/index.m3u8', logo: 'https://i.imgur.com/4PUUp3E.png', website: 'https://www.newvision.co.ug/tv/11', region: 'Northern', city: 'Gulu', language: 'Luo & English', category: 'General', schedule: 'continuous' },
  { id: 'tooro-tv', name: 'Tooro TV', streamUrl: 'https://media.hydeinnovations.com/Tooro_TV-srt/index.m3u8', logo: 'https://i.imgur.com/2bwPHgZ.png', website: 'https://toorotv.com/', region: 'Western', city: 'Fort Portal', language: 'Rutooro & English', category: 'General', schedule: 'continuous' },
  { id: 'tayari-west-tv', name: 'Tayari West TV', streamUrl: 'https://stream.hydeinnovations.com/tarari-west/index.m3u8', logo: 'https://i.imgur.com/tbnOtUZ.jpeg', website: '', region: 'Western', city: 'Mbarara', language: 'Runyankore & English', category: 'General', schedule: 'continuous' },
  { id: 'krc-tv', name: 'KRC TV', streamUrl: 'https://channels.ad-ug.com/live/ch03/index.m3u8', logo: 'https://i.imgur.com/8c9Uqks.jpeg', website: 'https://krcfm.com/', region: 'Western', city: 'Fort Portal', language: 'Rutooro & English', category: 'General', schedule: 'continuous' },
  { id: 'ktv', name: 'KTV', streamUrl: 'https://stream.kingdommediaug.com/ktv/video.m3u8', logo: 'https://i.imgur.com/IA8Srft.jpg', website: 'https://kingdommediaug.com/', region: 'Central', city: 'Kampala', language: 'Luganda & English', category: 'General', schedule: 'continuous' },
  { id: 'btv', name: 'BTV', streamUrl: 'https://streamfi-alphadgtl1.zettawiseroutes.com:8181/hls/stream.m3u8', logo: 'https://i.imgur.com/rcHZ1al.png', website: 'https://imc.ug/', region: 'Central', city: 'Kampala', language: 'Luganda & English', category: 'Entertainment', schedule: 'continuous' },
  { id: 'alpha-digital', name: 'Alpha Digital', streamUrl: 'https://streamfi-alphatvdgtl1.zettawiseroutes.com:8181/hls/stream.m3u8', logo: 'https://i.imgur.com/sLt242H.png', website: 'https://imc.ug/', region: 'Central', city: 'Kampala', language: 'English', category: 'Faith', schedule: 'continuous' },
  { id: 'dream-tv', name: 'Dream TV', streamUrl: 'https://streamfi-dreamtv1.zettawiseroutes.com:8181/hls/stream.m3u8', logo: 'https://i.imgur.com/XRUDhqQ.png', website: 'https://imc.ug/', region: 'Central', city: 'Kampala', language: 'Luganda & English', category: 'Faith', schedule: 'continuous' },
  { id: 'doxa-tv', name: 'Doxa TV', streamUrl: 'https://streamfi-alphadgtl1.zettawiseroutes.com:8181/hls/stream_hd720.m3u8', logo: 'https://i.imgur.com/Lo3PJPA.png', website: 'https://imc.ug/', region: 'Central', city: 'Kampala', language: 'English', category: 'Faith', schedule: 'continuous' },
  { id: 'ark-tv', name: 'Ark TV', streamUrl: 'https://stream.hydeinnovations.com/arktv-international/index.fmp4.m3u8', logo: 'https://i.imgur.com/yCHNZXD.png', website: 'https://www.holycityentebbe.org/', region: 'Central', city: 'Entebbe', language: 'Luganda & English', category: 'Faith', schedule: 'scheduled' },
  { id: 'kbs-tv', name: 'KBS TV', streamUrl: 'https://kbstv.co.ug/live/abr/master.m3u8', logo: 'https://i.imgur.com/yOBbuCg.png', website: 'https://kbstv.co.ug/', region: 'Central', city: 'Kampala', language: 'Luganda & English', category: 'Entertainment', schedule: 'continuous' },
  { id: 'spark-tv', name: 'Spark TV', streamUrl: 'https://ams-2629.antmedia.cloud/LiveApp/streams/spark2026_adaptive.m3u8', logo: 'https://i.imgur.com/c4pthr9.png', website: 'https://www.sparktv.co.ug/', region: 'Central', city: 'Kampala', language: 'Luganda & English', category: 'Entertainment', schedule: 'continuous' },
  { id: 'fort-tv', name: 'FORT TV', streamUrl: 'https://fort.co-works.org/memfs/87017643-274a-4bc0-a786-7767a0d159c2.m3u8', logo: 'https://i.ibb.co/4KN5zW9/fort-tv-logo-GENE.png', website: 'https://fort.co-works.org/', region: 'Western', city: 'Fort Portal', language: 'Rutooro & English', category: 'Entertainment', schedule: 'continuous' },
];

// Streams that failed scripts/check-live-links.py are shown as Scheduled.
const offlineTv = new Set<string>(liveStatus.tv);
export const ugandaLiveTvChannels: LiveTvChannel[] = ugandaPresets.map(channel => ({ ...channel, ...(offlineTv.has(channel.id) ? { schedule: 'scheduled' as const } : {}), country: 'Uganda', countryCode: 'UG', categories: [channel.category] }));
const countryNames = new Map(liveTvCountries.map(country => [country.code, country.name]));
// Verified streams that the IPTV-org snapshot does not carry yet.
const extraLiveTvChannels: LiveTvChannel[] = [
  { id: 'naija-gold-tv', name: 'Naija Gold TV', streamUrl: 'https://streams2.sofast.tv/ptnr-limex/title-Naija_Gold_LIMEX/v1/master/611d79b11b77e2f571934fd80ca1413453772ac7/a073607c-e642-458a-a502-d2dc6ab07e04/master.m3u8', logo: '', website: 'https://naijaonline.tv/naija-gold-tv', region: '', city: '', language: 'English', category: 'Movies', schedule: 'continuous', country: countryNames.get('NG') ?? 'Nigeria', countryCode: 'NG', categories: ['Movies'] },
];
const categoryNames = new Map(catalogInfo.categories.map(category => [category.id, category.id === 'religious' ? 'Faith' : category.name]));
type InternationalRow = [string, string, string, string, string, string, string, string[], boolean];
const adaptInternational = (rows: InternationalRow[]) => rows.map(([id, name, streamUrl, logo, website, countryCode, language, categoryIds, scheduled]): LiveTvChannel => {
  const categories = categoryIds.map(category => categoryNames.get(category) ?? 'General');
  return { id, name, streamUrl, logo, website, countryCode, country: countryNames.get(countryCode) ?? countryCode, region: '', city: '', language, categories, category: categories[0] ?? 'General', schedule: scheduled ? 'scheduled' : 'continuous' };
});
export const liveTvChannels: LiveTvChannel[] = [...ugandaLiveTvChannels, ...extraLiveTvChannels, ...adaptInternational(internationalCatalog as InternationalRow[])];
export async function loadTvCatalog(): Promise<LiveTvChannel[]> {
  const { default: rows } = await import('./tv-snapshot');
  return [...ugandaLiveTvChannels, ...extraLiveTvChannels, ...adaptInternational(rows)];
}
export const liveTvCountryCounts = new Map<string, number>(Object.entries(countryCounts));
for (const channel of [...ugandaLiveTvChannels, ...extraLiveTvChannels]) liveTvCountryCounts.set(channel.countryCode, (liveTvCountryCounts.get(channel.countryCode) ?? 0) + 1);
const channelById = new Map(liveTvChannels.map(channel => [channel.id, channel]));

const featuredIds = ['bukedde-tv-1', 'tv-west', 'wan-luo-tv', 'tooro-tv', 'dream-tv', 'ktv'];
export const featuredLiveTvChannels = featuredIds.flatMap(id => liveTvChannels.filter(channel => channel.id === id));
const heroIds = ['bukedde-tv-1', 'spark-tv', 'tv-west', 'tooro-tv', 'wan-luo-tv', 'iptv-AlJazeera.qa-2995', 'iptv-AkiliKids.ke-2900', 'iptv-RedBullTV.at-13725'];
const heroNames: Record<string, string> = { 'iptv-AlJazeera.qa-2995': 'Al Jazeera English' };
export const heroLiveTvChannels = heroIds.flatMap(id => liveTvChannels.filter(channel => channel.id === id).map(channel => heroNames[id] ? { ...channel, name: heroNames[id] } : channel));
export const defaultLiveTvChannel = (() => {
  const channel = liveTvChannels.find(entry => entry.id === 'bukedde-tv-1');
  if (!channel) throw new Error('The default live TV channel is missing.');
  return channel;
})();

export interface LiveTvSearch {
  q?: string;
  region?: string;
  category?: string;
  channel?: string;
  country?: string;
  continent?: string;
}

export function validateLiveTvSearch(search: Record<string, unknown>): LiveTvSearch {
  const value = (key: keyof LiveTvSearch) => typeof search[key] === 'string' && search[key] ? { [key]: search[key] } : {};
  return { ...value('q'), ...value('region'), ...value('category'), ...value('channel'), ...value('country'), ...value('continent') };
}

export function getLiveTvChannel(id?: string, source = liveTvChannels) {
  return id ? (source === liveTvChannels ? channelById.get(id) : source.find(channel => channel.id === id)) : undefined;
}

// Search text is built once per channel, not on every keystroke.
const haystacks = new WeakMap<LiveTvChannel, string>();
function haystack(channel: LiveTvChannel) {
  let value = haystacks.get(channel);
  if (value === undefined) { value = `${channel.name} ${channel.country} ${channel.city} ${channel.region} ${channel.language} ${channel.categories.join(' ')}`.toLowerCase(); haystacks.set(channel, value); }
  return value;
}
const adult = (channel: LiveTvChannel) => channel.categories.includes('XXX');

export function filterLiveTvChannels(query = '', region = '', category = '', country = '', continent = '', source = liveTvChannels) {
  const needle = query.trim().toLowerCase();
  return source.filter(channel =>
    (!region || channel.region === region) &&
    (!category || channel.categories.includes(category)) &&
    (category === 'XXX' || !adult(channel)) &&
    (!country || country === 'all' || channel.countryCode === country) &&
    (!continent || continentOf(channel.countryCode) === continent) &&
    (!needle || haystack(channel).includes(needle)),
  );
}

/** Channels from one country, cached because the player tray asks on every render. */
const byCountry = new Map<string, LiveTvChannel[]>();
export function liveTvChannelsInCountry(code: string, source = liveTvChannels) {
  if (source !== liveTvChannels) return source.filter(channel => channel.countryCode === code);
  let list = byCountry.get(code);
  if (!list) { list = liveTvChannels.filter(channel => channel.countryCode === code); byCountry.set(code, list); }
  return list;
}

export interface LiveTvShelfGroup { id: string; title: string; eyebrow: string; channels: LiveTvChannel[]; search: LiveTvSearch }
const SHELF_SIZE = 16;
const genreShelves: { category: string; title: string }[] = [
  { category: 'News', title: 'News channels' },
  { category: 'Kids', title: 'Cartoons & kids' },
  { category: 'Music', title: 'Music TV' },
  { category: 'Documentary', title: 'Documentaries' },
  { category: 'Sports', title: 'Sports channels' },
  { category: 'Movies', title: 'Movie channels' },
  { category: 'Education', title: 'Learning & education' },
  { category: 'Faith', title: 'Faith & gospel' },
];
// Prefer channels with a logo and spread picks across countries so one country cannot fill a shelf.
function pick(channels: LiveTvChannel[]) {
  const seen = new Map<string, number>();
  const ordered = [...channels.filter(c => c.logo), ...channels.filter(c => !c.logo)];
  const picked: LiveTvChannel[] = [];
  const names = new Set<string>();
  for (const channel of ordered) {
    const count = seen.get(channel.countryCode) ?? 0;
    if (count >= 3 || names.has(channel.name)) continue;
    seen.set(channel.countryCode, count + 1); names.add(channel.name); picked.push(channel);
    if (picked.length >= SHELF_SIZE) break;
  }
  return picked;
}
let shelfCache: { genres: LiveTvShelfGroup[]; continents: LiveTvShelfGroup[] } | undefined;
export function liveTvShelfGroups() {
  if (shelfCache) return shelfCache;
  const safe = liveTvChannels.filter(channel => !adult(channel));
  const genres = genreShelves.map(({ category, title }) => ({ id: `genre-${category}`, title, eyebrow: 'Live TV by genre',
    channels: pick(safe.filter(channel => channel.categories.includes(category))), search: { category, country: 'all' } }));
  const continentGroups = continents.map((continent: Continent) => ({ id: `continent-${continent}`, title: `Live TV from ${continent}`, eyebrow: 'Live TV by continent',
    channels: pick(safe.filter(channel => continentOf(channel.countryCode) === continent)), search: { continent, country: 'all' } }));
  shelfCache = { genres: genres.filter(g => g.channels.length), continents: continentGroups.filter(g => g.channels.length) };
  return shelfCache;
}

/** Live channels matching a search, best name matches first. */
export function searchLiveTvChannels(query: string, limit = 60, source = liveTvChannels) {
  return query.trim().length < 2 ? [] : rankByName(filterLiveTvChannels(query, '', '', '', '', source), query, c => c.name).slice(0, limit);
}
