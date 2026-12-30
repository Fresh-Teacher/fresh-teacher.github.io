import { queryOptions } from '@tanstack/react-query';
import { readCatalog, extraCatalog } from './catalog';
import { notFound } from '@tanstack/react-router';
import { adaptArtist, type ArtistSummary, type MusicTrack, type RawArtist } from './types';

export interface HomeCollection { id: string; title: string; tracks: MusicTrack[]; trackCount?: number }
export interface HomeData {
  totalArtists: number; totalTracks: number;
  featured: MusicTrack[]; quick: MusicTrack[]; countdown: MusicTrack[];
  artists: ArtistSummary[]; icons: ArtistSummary[];
  collections: HomeCollection[]; discovery: MusicTrack[];
}
export const homeOptions = () => queryOptions({
  queryKey: ['home'], queryFn: async () => {
    const [home, extra] = await Promise.all([readCatalog<HomeData>('home.json'), extraCatalog()]);
    return { ...home, totalArtists: home.totalArtists + extra.artists.length, totalTracks: home.totalTracks + extra.totalTracks, collections: [...home.collections, ...extra.collections] };
  }, staleTime: 300_000,
});

export const mixOptions = (id: string) => queryOptions({
  queryKey: ['mix', id], staleTime: 300_000, gcTime: 60_000,
  queryFn: async () => {
    const extra = await extraCatalog();
    const external = extra.collections.find(collection => collection.id === id);
    if (external) return readCatalog<HomeCollection>(external.data);
    const home = await readCatalog<HomeData>('home.json');
    const collection = home.collections.find(item => item.id === id);
    if (!collection) throw notFound();
    return collection;
  },
});

// Each batch touches only six artist files, never the master catalog.
export const discoveryOptions = (batch: number) => queryOptions({
  queryKey: ['home-discovery', batch], staleTime: 300_000, gcTime: 60_000,
  queryFn: async () => {
    if (!Number.isInteger(batch) || batch < 0) throw new Error('Invalid discovery batch.');
    const offset = 100 + batch * 6;
    const directoryPage = Math.floor(offset / 100) + 1;
    const directory = await readCatalog<{ items: ArtistSummary[]; totalArtists: number }>(`directory/${directoryPage}.json`);
    const selected = directory.items.slice(offset % 100, offset % 100 + 6);
    // The final slots of a directory page continue into the next page.
    if (selected.length < 6 && offset + selected.length < directory.totalArtists) {
      const next = await readCatalog<{ items: ArtistSummary[] }>(`directory/${directoryPage + 1}.json`);
      selected.push(...next.items.slice(0, 6 - selected.length));
    }
    const results = await Promise.all(selected.map(async artist => {
      const data = adaptArtist(artist.id, await readCatalog<RawArtist>(artist.data));
      return data.tracks.filter(track => track.audioUrl).slice(0, 4).map(track => ({
        ...track, cover: !track.cover || track.cover.includes('no_cover') ? data.image : track.cover,
      }));
    }));
    return { tracks: results.flat(), more: offset + 6 < directory.totalArtists };
  },
});

export function uniqueTracks(tracks: MusicTrack[]) {
  const seen = new Set<string>();
  return tracks.filter(track => {
    const key = `${track.artistId}/${track.id}`;
    if (seen.has(key)) return false;
    seen.add(key); return true;
  });
}