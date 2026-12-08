import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';
import { MusicPlayerProvider, useMusicPlayer } from '@/components/music/MusicPlayerProvider';
import { playbackFeatures } from '@/lib/music/playback-policy';
import { filterStations, heroStations, liveStations } from '@/lib/music/live-stations';
import type { MusicTrack } from '@/lib/music/types';

const station: MusicTrack = { id: 'station', artistId: 'live-radio', title: 'Station', artist: 'Kampala', cover: '', audioUrl: 'https://example.com/live', kind: 'radio' };
const song: MusicTrack = { id: 'song', artistId: 'artist', title: 'Song', artist: 'Artist', cover: '', audioUrl: 'https://example.com/song.mp3' };

describe('live radio playback policy', () => {
  for (const region of ['Central', 'Eastern', 'Northern', 'Western']) {
    it(`shows exactly one ${region} station in the slideshow`, () => {
      expect(heroStations.filter(track => track.station?.region === region)).toHaveLength(1);
    });
  }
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
    expect(filterStations('crooze').map(track => track.id)).toEqual(['crooze-fm']);
    expect(filterStations('', 'Northern').every(track => track.station?.region === 'Northern')).toBe(true);
    expect(filterStations('', '', 'Faith').length).toBeGreaterThan(0);
    expect(filterStations('SIMBA').map(track => track.id)).toEqual(['radio-simba']);
    expect(filterStations('not-a-station')).toEqual([]);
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
});