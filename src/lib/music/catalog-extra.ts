import type { ArtistSummary, SongResult } from './types';
import type { HomeCollection } from './home';

/** Separate provider index keeps the original read-only catalog unchanged. */
export interface ExtraCatalog {
  totalTracks: number;
  artists: ArtistSummary[];
  collections: Array<HomeCollection & { trackCount: number; data: string }>;
}
export interface ExtraSearch { songs: SongResult[] }