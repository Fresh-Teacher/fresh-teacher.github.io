import galaxy from '@/assets/galaxy-fm-logo.webp.asset.json';
import simba from '@/assets/radio-simba-logo.webp.asset.json';
import crooze from '@/assets/crooze-fm-logo.webp.asset.json';
import catalog from './live-stations-catalog.json';
import type { MusicTrack } from './types';

export const stationRegions = ['Central', 'Eastern', 'Northern', 'Western'] as const;
export const stationGenres = ['Music', 'News & Talk', 'Faith', 'Sports'] as const;

// Catalog rows: [id, title, frequency, region, genre, streamUrl, logo, website, language].
// Built from public Radio Browser listings; only HTTPS streams that answered with audio on 2026-12-08.
type Row = [string, string, string, string, string, string, string, string, string];
const localLogos: Record<string, string> = { 'galaxy-fm': galaxy.url, 'radio-simba': simba.url, 'crooze-fm': crooze.url };
const cities: Record<string, string> = { Central: 'Kampala', Eastern: 'Eastern Uganda', Northern: 'Northern Uganda', Western: 'Western Uganda' };

export const liveStations: MusicTrack[] = (catalog as Row[]).map(([id, title, frequency, region, genre, audioUrl, logo, website, language]) => ({
  id, title, audioUrl, artistId: 'live-radio', kind: 'radio',
  artist: `${frequency} · ${cities[region] ?? 'Uganda'}`,
  cover: localLogos[id] ?? logo,
  station: { frequency, location: `${region} Uganda`, language: language || 'Uganda', website, region, genre },
}));

const featuredIds = ['galaxy-fm', 'radio-simba', 'crooze-fm', 'capital-fm', 'bukedde-fm', 'kfm', 'radio-maria', 'pearl-fm', 'nbs-fm', 'baba-fm', 'busoga-one-fm', 'radio-pacis'];
export const featuredStations = featuredIds.flatMap(id => liveStations.filter(s => s.id === id));

// Keep the slideshow region-balanced without changing the featured station shelf.
export const heroStations = stationRegions.flatMap(region => {
  const station = featuredStations.find(track => track.station?.region === region)
    ?? liveStations.find(track => track.station?.region === region);
  return station ? [station] : [];
});

export function filterStations(query: string, region = '', genre = '') {
  const needle = query.trim().toLowerCase();
  return liveStations.filter(s => (!region || s.station?.region === region) && (!genre || s.station?.genre === genre)
    && `${s.title} ${s.artist} ${s.station?.location} ${s.station?.language} ${s.station?.genre}`.toLowerCase().includes(needle));
}
