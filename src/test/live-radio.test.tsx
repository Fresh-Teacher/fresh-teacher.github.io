import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';
import { MusicPlayerProvider, useMusicPlayer } from '@/components/music/MusicPlayerProvider';
import { playbackFeatures } from '@/lib/music/playback-policy';
import { countryStationCounts, filterStations, heroStations, localFeaturedStations, liveStations, loadRadioCatalog, radioCatalogMetadata, radioCountries, ugandaStations } from '@/lib/music/live-stations';
import type { MusicTrack } from '@/lib/music/types';
import { buildRadioSnapshot, type DirectoryStation } from '../../scripts/radio-catalog';

const station: MusicTrack = { id: 'station', artistId: 'live-radio', title: 'Station', artist: 'Kampala', cover: '', audioUrl: 'https://example.com/live', kind: 'radio' };
const song: MusicTrack = { id: 'song', artistId: 'artist', title: 'Song', artist: 'Artist', cover: '', audioUrl: 'https://example.com/song.mp3' };

describe('live radio playback policy', () => {
  it('keeps all 85 original Uganda presets alongside the verified additions', () => {
    expect(ugandaStations).toHaveLength(289);
    expect(filterStations('', '', '', 'Uganda').slice(0, 85).map(track => track.id)).toEqual(ugandaStations.slice(0, 85).map(track => track.id));
    expect(ugandaStations.find(track => track.id === 'galaxy-fm')?.audioUrl).toBe('https://stream.zeno.fm/ahtmyttw5mftv');
  });
  it('includes both CBS FM channels with secure streams and their Kampala details', () => {
    const emmanduso = ugandaStations.find(track => track.id === 'cbs-emmanduso');
    const eyobujjajja = ugandaStations.find(track => track.id === 'cbs-eyobujjajja');
    expect(emmanduso).toMatchObject({ title: 'CBS Emmanduso', audioUrl: 'https://s5.voscast.com:9905/EMMANDUSO', artist: '89.2 FM · Kampala', station: { frequency: '89.2 FM', location: 'Kampala, Uganda', region: 'Central', countryCode: 'UG' } });
    expect(eyobujjajja).toMatchObject({ title: "CBS Ey'Obujjajja", audioUrl: 'https://s5.voscast.com:9909/EYOBUJJAJJA', artist: '88.8 FM · Kampala', station: { frequency: '88.8 FM', location: 'Kampala, Uganda', region: 'Central', countryCode: 'UG' } });
  });
  it('provides all 249 ISO country and territory categories without inventing streams', () => {
    expect(radioCountries).toHaveLength(249);
    expect(new Set(radioCountries.map(country => country.code)).size).toBe(249);
    expect(radioCountries.find(country => country.code === 'KE')?.name).toBe('Kenya');
    expect(countryStationCounts.get('Bouvet Island')).toBe(0);
    expect(filterStations('', '', '', 'Bouvet Island')).toEqual([]);
  });
  it('filters international stations by country, language and genre together', async () => {
    const all = await loadRadioCatalog();
    const kenya = filterStations('', '', '', 'Kenya', '', all);
    expect(kenya.length).toBeGreaterThan(20);
    expect(kenya.every(track => track.station?.countryCode === 'KE')).toBe(true);
    const uk = filterStations('english', '', 'Music', 'United Kingdom', '', all);
    expect(uk.length).toBeGreaterThan(0);
    expect(uk.every(track => track.station?.genre === 'Music' && track.station.countryCode === 'GB')).toBe(true);
  }, 30000);
  it('ships a consistent static snapshot without a country quota', async () => {
    const all = await loadRadioCatalog();
    expect(all.length).toBeGreaterThan(3097);
    expect(liveStations.length).toBeLessThan(all.length);
    expect(radioCatalogMetadata.totalStations).toBe(all.length);
    expect([...countryStationCounts.values()].filter(count => count > 0)).toHaveLength(radioCatalogMetadata.countriesWithStations);
    expect(countryStationCounts.get('United States')).toBeGreaterThan(100);
    const international = all.filter(track => track.id.startsWith('rb-'));
    expect(new Set(international.map(track => `${track.station?.countryCode}:${track.audioUrl.replace(/\/$/, '')}`)).size).toBe(international.length);
  });
  it('starts the slideshow with CBS Emmanduso followed by Galaxy and removes Radio Pacis', () => {
    expect(heroStations.slice(0, 2).map(track => track.id)).toEqual(['cbs-emmanduso', 'galaxy-fm']);
    expect(heroStations.map(track => track.id)).not.toContain('radio-pacis');
    expect(heroStations).toHaveLength(4);
  });
  it('keeps the local shelf bounded and exclusively Ugandan with both leading favorites', () => {
    expect(localFeaturedStations).toHaveLength(16);
    expect(localFeaturedStations.every(track => track.station?.countryCode === 'UG')).toBe(true);
    expect(localFeaturedStations.slice(0, 2).map(track => track.id)).toEqual(['cbs-emmanduso', 'galaxy-fm']);
    expect(new Set(localFeaturedStations.map(track => track.id)).size).toBe(16);
  });
  for (const feature of ['seek', 'download', 'queue', 'shuffle', 'repeat', 'speed', 'skip'] as const) {
    it(`removes music-specific ${feature} for radio only`, () => {
      expect(playbackFeatures(station)[feature]).toBe(false);
      expect(playbackFeatures(song)[feature]).toBe(true);
    });
  }
  it('keeps radio identities separate from songs', () => {
    expect(liveStations.every(track => track.kind === 'radio' && track.artistId === 'live-radio')).toBe(true);
    expect(liveStations.length).toBeGreaterThan(50);
    expect(new Set(liveStations.map(track => track.id)).size).toBe(liveStations.length);
    expect(liveStations.every(track => track.audioUrl.startsWith('https://'))).toBe(true);
  });
  it('searches the whole station catalog by city and station name', () => {
    expect(filterStations('crooze').map(track => track.id)).toContain('crooze-fm');
    expect(filterStations('', 'Northern').every(track => track.station?.region === 'Northern')).toBe(true);
    expect(filterStations('', '', 'Faith').length).toBeGreaterThan(0);
    expect(filterStations('SIMBA').map(track => track.id)).toContain('radio-simba');
    expect(filterStations('not-a-station')).toEqual([]);
  });
});

describe('uncapped static directory selection', () => {
  const makeStation = (id: string, patch: Partial<DirectoryStation> = {}): DirectoryStation => ({
    stationuuid: id, name: `Station ${id}`, countrycode: 'US', url: `https://radio.example/${id}`,
    lastcheckok: 1, ...patch,
  });
  const countries = [{ code: 'US' }, { code: 'UG' }, { code: 'KE' }];
  it('keeps all 150 eligible stations in one country rather than stopping at 100', () => {
    const records = Array.from({ length: 150 }, (_, index) => makeStation(String(index)));
    expect(buildRadioSnapshot(records, countries, []).rows).toHaveLength(150);
  });
  it('excludes failed health checks and streams that resolve to plain HTTP', () => {
    const records = [makeStation('healthy'), makeStation('broken', { lastcheckok: 0 }),
      makeStation('http', { url_resolved: 'http://radio.example/live' })];
    expect(buildRadioSnapshot(records, countries, []).rows.map(row => row[0])).toEqual(['rb-healthy']);
  });
  it('removes duplicate streams within a country but retains them in another country', () => {
    const records = [makeStation('a', { url: 'https://radio.example/live' }),
      makeStation('b', { url: 'https://radio.example/live/' }),
      makeStation('c', { url: 'https://radio.example/live', countrycode: 'KE' })];
    expect(buildRadioSnapshot(records, countries, []).rows.map(row => row[0])).toEqual(['rb-a', 'rb-c']);
  });
  it('adds new Uganda streams without duplicating an existing preset', () => {
    const presets = [['galaxy-fm', 'Galaxy FM', '', '', '', 'https://stream.zeno.fm/ahtmyttw5mftv']];
    const records = [makeStation('galaxy', { countrycode: 'UG', url: 'https://stream.zeno.fm/ahtmyttw5mftv' }),
      makeStation('new-uganda', { countrycode: 'UG' })];
    expect(buildRadioSnapshot(records, countries, presets).rows.map(row => row[0])).toEqual(['rb-new-uganda']);
  });
  it('does not assign an unknown or missing country to an invented category', () => {
    expect(buildRadioSnapshot([makeStation('unknown', { countrycode: '' })], countries, []).rows).toEqual([]);
  });
});

describe('shared radio and song audio provider', () => {
  let player: ReturnType<typeof useMusicPlayer> | undefined;
  function Probe() { player = useMusicPlayer(); return null; }
  beforeEach(() => {
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
    render(<MusicPlayerProvider><Probe /></MusicPlayerProvider>);
  });
  afterEach(() => { cleanup(); vi.restoreAllMocks(); });
  it('switches from a song to one station at normal speed without shuffle or repeat', () => {
    act(() => { player?.playTrack(song); player?.setPlaybackRate(2); player?.setRepeat(true); player?.setShuffle(true); });
    act(() => player?.playTrack(station, [song, station]));
    expect(player?.currentTrack?.id).toBe('station');
    expect(player?.queue.map(track => track.id)).toEqual(['station']);
    expect(player?.playbackRate).toBe(1);
    expect(player?.repeat).toBe(false);
    expect(player?.shuffle).toBe(false);
    expect(document.querySelectorAll('audio')).toHaveLength(1);
  });
  it('does not queue songs or change speed during a live broadcast', () => {
    act(() => player?.playTrack(station));
    act(() => { player?.addToQueue(song); player?.setPlaybackRate(2); player?.setShuffle(true); });
    expect(player?.queue).toEqual([station]);
    expect(player?.playbackRate).toBe(1);
    expect(player?.shuffle).toBe(false);
  });
  it('reconnects the same station and can then return to song playback', () => {
    act(() => player?.playTrack(station));
    const loads = vi.mocked(HTMLMediaElement.prototype.load).mock.calls.length;
    act(() => player?.playTrack(station));
    expect(vi.mocked(HTMLMediaElement.prototype.load).mock.calls.length).toBeGreaterThan(loads);
    act(() => player?.playTrack(song));
    expect(player?.currentTrack?.kind).toBeUndefined();
    expect(player?.queue).toEqual([song]);
  });
  it('pauses a playing movie or TV channel when radio starts', () => {
    const video = document.createElement('video');
    document.body.append(video);
    const pause = vi.spyOn(video, 'pause');
    act(() => player?.playTrack(station));
    const audio = document.querySelector('audio');
    if (!audio) throw new Error('Global audio is missing');
    act(() => { audio.dispatchEvent(new Event('play')); });
    expect(pause).toHaveBeenCalled();
    video.remove();
  });
});