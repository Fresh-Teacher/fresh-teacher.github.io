import { createSearchRanker } from '../search-ranking';
import type { ArtistSummary, SongResult } from './types';

export interface RadioSearchIndex {
  artists: ArtistSummary[];
  songs: Array<[id: string, title: string, artistIndex: number]>;
}

export function rankRadioIndex(index: RadioSearchIndex, query: string) {
  const rank = createSearchRanker(query);
  const artists = index.artists.flatMap(artist => {
    const score = rank(artist.name);
    return score === null ? [] : [{ item: artist, score }];
  });
  const songs = index.songs.flatMap(([id, title, artistIndex]) => {
    const artist = index.artists[artistIndex];
    if (!artist) return [];
    const score = rank(title, artist.name);
    return score === null ? [] : [{ item: { id, title, artist: artist.name, artistId: artist.id } satisfies SongResult, score }];
  });
  return { artists, songs };
}

export async function searchRadioCatalog(
  query: string, page: number, read: (path: string) => Promise<RadioSearchIndex>,
  addedArtists: ArtistSummary[], addedSongs: SongResult[],
) {
  const size = 200;
  const offset = (Math.max(1, Math.min(512, Math.floor(page) || 1)) - 1) * size;
  const artists: Array<{ item: ArtistSummary; score: number }> = [];
  const songs: Array<{ item: SongResult; score: number }> = [];
  const compare = <T extends { name?: string; title?: string; id: string }>(a: { item: T; score: number }, b: { item: T; score: number }) =>
    a.score - b.score || (a.item.name ?? a.item.title ?? '').localeCompare(b.item.name ?? b.item.title ?? '') || a.item.id.localeCompare(b.item.id);
  // Read two small files at a time; never load the old 37 MB duplicate shard collection.
  for (let i = 0; i < 8; i += 2) {
    const chunks = await Promise.all([read(`smart-search-${i}.json`), read(`smart-search-${i + 1}.json`)]);
    for (const chunk of chunks) {
      const matches = rankRadioIndex(chunk, query);
      artists.push(...matches.artists); songs.push(...matches.songs);
    }
    artists.sort(compare); songs.sort(compare);
    artists.length = Math.min(artists.length, offset + size + 1);
    songs.length = Math.min(songs.length, offset + size + 1);
  }
  const rank = createSearchRanker(query);
  for (const item of addedArtists) { const score = rank(item.name); if (score !== null) artists.push({ item, score }); }
  for (const item of addedSongs) { const score = rank(item.title, item.artist); if (score !== null) songs.push({ item, score }); }
  const unique = <T extends { id: string; artistId?: string }>(rows: Array<{ item: T; score: number }>) => {
    const seen = new Set<string>();
    return rows.sort(compare).filter(({ item }) => {
      const key = `${item.artistId ?? ''}:${item.id}`;
      if (seen.has(key)) return false;
      seen.add(key); return true;
    });
  };
  const a = unique(artists), s = unique(songs);
  return { artists: a.slice(offset, offset + size).map(row => row.item), songs: s.slice(offset, offset + size).map(row => row.item), more: a.length > offset + size || s.length > offset + size };
}