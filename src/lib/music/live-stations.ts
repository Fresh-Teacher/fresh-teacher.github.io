import { rankByName } from '@/lib/live/rank';
import catalog from './live-stations-catalog.json';
import liveStatus from '@/data/live-status.json';
// Streams that failed scripts/check-live-links.py are shown as Scheduled.
const offlineRadio = new Set<string>(liveStatus.radio);
import internationalCatalog from './radio-home-snapshot.json';
import countryCounts from './radio-country-counts.json';
import countries from './radio-countries.json';
import metadata from './radio-catalog-metadata.json';
import type { MusicTrack } from './types';
import { continentOf, continents } from '@/lib/live/continents';

export const stationRegions = ['Central', 'Eastern', 'Northern', 'Western'] as const;
export const stationGenres = ['Music', 'News & Talk', 'Faith', 'Sports'] as const;

// Catalog rows: [id, title, frequency, region, genre, streamUrl, logo, website, language, city?].
// Radio Browser presets plus Radio-Uganda additions whose HTTPS streams returned audio on 2026-12-23.
type Row = [string, string, string, string, string, string, string, string, string, string?];
const cities: Record<string, string> = { Central: 'Kampala', Eastern: 'Eastern Uganda', Northern: 'Northern Uganda', Western: 'Western Uganda' };

export const ugandaStations: MusicTrack[] = (catalog as Row[]).map(([id, title, frequency, region, genre, audioUrl, logo, website, language, city]) => ({
  id, title, audioUrl, artistId: 'live-radio', kind: 'radio',
  artist: `${frequency} · ${city ?? cities[region] ?? 'Uganda'}`,
  cover: logo,
  station: { frequency, location: city ? `${city}, Uganda` : `${region} Uganda`, language: language || 'Uganda', website, region, genre, country: 'Uganda', countryCode: 'UG', status: offlineRadio.has(id) ? 'scheduled' : 'live' },
}));

export const radioCountries = countries;
export const radioCatalogMetadata = metadata;
const countryNames = new Map(countries.map(country => [country.code, country.name]));
// Snapshot rows: [id, title, countryCode, state, genre, stream, logo, website, languages, tags].
type InternationalRow = [string, string, string, string, string, string, string, string, string, string];
const adaptInternational = (rows: InternationalRow[]): MusicTrack[] => rows.map(([id, title, countryCode, state, genre, audioUrl, cover, website, language, tags]) => {
  const country = countryNames.get(countryCode) ?? countryCode;
  const location = state ? `${state}, ${country}` : country;
  return { id, title, audioUrl, cover, artistId: 'live-radio', kind: 'radio', artist: location,
    station: { frequency: 'Online', location, language, website, genre, country, countryCode, tags } };
});
export const liveStations: MusicTrack[] = [...ugandaStations, ...adaptInternational(internationalCatalog as InternationalRow[])];
export async function loadRadioCatalog(): Promise<MusicTrack[]> {
  const { default: rows } = await import('./radio-snapshot');
  return [...ugandaStations, ...adaptInternational(rows)];
}
export const countryStationCounts = new Map(countries.map(country => [country.name,
  (countryCounts as Record<string, number>)[country.code] ?? 0]));
// The Uganda filter intentionally shows the curated local presets, not Radio Browser's mislabeled UG rows.
countryStationCounts.set('Uganda', ugandaStations.length);

const featuredIds = ['galaxy-fm', 'radio-simba', 'crooze-fm', 'capital-fm', 'bukedde-fm', 'kfm', 'radio-maria', 'pearl-fm', 'nbs-fm', 'baba-fm', 'busoga-one-fm', 'radio-pacis'];
export const featuredStations = featuredIds.flatMap(id => liveStations.filter(s => s.id === id));

// Lead with Uganda's requested favorites; keep the other regional highlights.
const heroIds = ['cbs-emmanduso', 'galaxy-fm', 'baba-fm', 'crooze-fm'];
export const heroStations = heroIds.flatMap(id => ugandaStations.filter(station => station.id === id));
// A bounded homepage preview; the Uganda directory contains every local station.
export const localFeaturedStations = [...heroStations, ...ugandaStations.filter(station => !heroIds.includes(station.id))].slice(0, 16);

const haystacks = new WeakMap<MusicTrack, string>();
function haystack(s: MusicTrack) {
  let value = haystacks.get(s);
  if (value === undefined) { value = `${s.title} ${s.artist} ${s.station?.location} ${s.station?.language} ${s.station?.genre} ${s.station?.country} ${s.station?.tags ?? ''}`.toLowerCase(); haystacks.set(s, value); }
  return value;
}

export function filterStations(query: string, region = '', genre = '', country = '', continent = '', source = liveStations) {
  const needle = query.trim().toLowerCase();
  return source.filter(s => (!region || s.station?.region === region) && (!genre || s.station?.genre === genre)
    && (!country || s.station?.country === country)
    && (!continent || continentOf(s.station?.countryCode) === continent)
    && (!needle || haystack(s).includes(needle)));
}

export interface StationShelfGroup { id: string; title: string; eyebrow: string; stations: MusicTrack[]; search: { genre?: string; continent?: string } }
function pickStations(list: MusicTrack[]) {
  const seen = new Map<string, number>();
  const real = (s: MusicTrack) => Boolean(s.cover) && !s.cover?.includes('ui-avatars.com') && !s.cover?.includes('gstatic.com/faviconV2');
  const picked: MusicTrack[] = [];
  for (const s of [...list.filter(real), ...list.filter(s => !real(s))]) {
    const code = s.station?.countryCode ?? '';
    const count = seen.get(code) ?? 0;
    if (count >= 3) continue;
    seen.set(code, count + 1); picked.push(s);
    if (picked.length >= 16) break;
  }
  return picked;
}
let shelfCache: { genres: StationShelfGroup[]; continents: StationShelfGroup[] } | undefined;
export function stationShelfGroups() {
  if (shelfCache) return shelfCache;
  const titles: Record<string, string> = { Music: 'Music radio worldwide', 'News & Talk': 'News & talk radio', Faith: 'Gospel & faith radio', Sports: 'Sports radio' };
  const genres = stationGenres.map(genre => ({ id: `genre-${genre}`, title: titles[genre] ?? genre, eyebrow: 'Radio by genre', stations: pickStations(liveStations.filter(s => s.station?.genre === genre)), search: { genre } }));
  const byContinent = continents.map(continent => ({ id: `continent-${continent}`, title: `Radio from ${continent}`, eyebrow: 'Radio by continent', stations: pickStations(liveStations.filter(s => continentOf(s.station?.countryCode) === continent)), search: { continent } }));
  shelfCache = { genres: genres.filter(g => g.stations.length), continents: byContinent.filter(g => g.stations.length) };
  return shelfCache;
}

/** Stations matching a search, best name matches first. */
export function searchStations(query: string, limit = 60, source = liveStations) {
  return query.trim().length < 2 ? [] : rankByName(filterStations(query, '', '', '', '', source), query, s => s.title).slice(0, limit);
}
