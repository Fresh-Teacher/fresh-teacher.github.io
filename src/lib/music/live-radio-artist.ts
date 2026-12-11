import { liveStations, loadRadioCatalog } from './live-stations';
import { LIVE_RADIO_ARTIST_ID, type ArtistData } from './types';

/**
 * Live stations live in memory (see live-stations.ts), not in the on-disk artist
 * catalog, so the shared song and artist pages need this equivalent view of them.
 */
export async function liveRadioArtist(stationId?: string): Promise<ArtistData> {
  const tracks = stationId && !stationId.startsWith('rb-') ? liveStations : await loadRadioCatalog();
  return {
    id: LIVE_RADIO_ARTIST_ID,
    name: 'Live radio',
    image: tracks.find(station => station.cover)?.cover ?? '',
    tracks,
  };
}
