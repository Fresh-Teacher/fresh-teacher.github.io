import { describe, expect, it } from 'vitest';
import { catalogResponseError } from '@/lib/music/catalog';
import { liveRadioArtist } from '@/lib/music/live-radio-artist';
import { LIVE_RADIO_ARTIST_ID } from '@/lib/music/types';
import { ugandaStations } from '@/lib/music/live-stations';
import catalog from '@/lib/music/live-stations-catalog.json';

describe('live station pages', () => {
  it('uses original catalog artwork instead of unavailable imported logo pointers', () => {
    for (const id of ['galaxy-fm', 'radio-simba', 'crooze-fm']) {
      const row = catalog.find(station => station[0] === id);
      expect(row).toBeDefined();
      expect(ugandaStations.find(station => station.id === id)?.cover).toBe(row?.[6]);
    }
  });
  it('resolves the bundled station list as an artist so station pages open', async () => {
    const artist = await liveRadioArtist();
    expect(artist.id).toBe(LIVE_RADIO_ARTIST_ID);
    const galaxy = artist.tracks.find(track => track.id === 'galaxy-fm');
    expect(galaxy?.audioUrl).toBe('https://stream.zeno.fm/ahtmyttw5mftv');
    expect(galaxy?.kind).toBe('radio');
    expect(galaxy?.station?.frequency).toBe('100.2 FM');
  });

  it('reads a catalog file the preview answers 406 for as a missing record', () => {
    const error = catalogResponseError(new Response('', { status: 406 }));
    expect((error as { isNotFound?: boolean }).isNotFound).toBe(true);
  });

  it('reads a catalog file answered 404 as a missing record', () => {
    const error = catalogResponseError(new Response('', { status: 404 }));
    expect((error as { isNotFound?: boolean }).isNotFound).toBe(true);
  });

  it('still reports a server failure as a load error', () => {
    const error = catalogResponseError(new Response('', { status: 500 }));
    expect(error instanceof Error && error.message).toBe('The music collection could not be loaded.');
    expect((error as { isNotFound?: boolean }).isNotFound).toBeUndefined();
  });

  it('accepts a successful catalog response', () => {
    expect(catalogResponseError(new Response('{}', { status: 200 }))).toBeUndefined();
  });
});
