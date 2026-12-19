import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MusicPlayerProvider, useMusicPlayer } from '@/components/music/MusicPlayerProvider';
import { cloudflareSongUrl } from '@/lib/cloudflare-media';

const original = 'https://www.djerycom.ug/uploads/mp3/example.mp3';
const migration = vi.hoisted(() => ({ verified: false }));
vi.mock('@/lib/cloudflare-verified', () => ({ isVerifiedCloudflareUrl: () => migration.verified }));
function Controls() {
  const player = useMusicPlayer();
  return <><button onClick={() => player.playTrack({ id: '19658-0', artistId: 'voices', title: 'Nakupenda', artist: '1000Voices', cover: '', audioUrl: original })}>Play song</button><p data-testid="error">{player.error}</p></>;
}

afterEach(() => { cleanup(); vi.restoreAllMocks(); migration.verified = false; });
it('plays a song from storage and quietly uses the original when the stored copy fails', async () => {
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
  vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
  render(<MusicPlayerProvider><Controls /></MusicPlayerProvider>);
  fireEvent.click(screen.getByRole('button', { name: 'Play song' }));
  const audio = document.querySelector('audio');
  if (!audio) throw new Error('No audio element');
  expect(audio.getAttribute('src')).toBe(cloudflareSongUrl(original));
  const plays = vi.mocked(HTMLMediaElement.prototype.play).mock.calls.length;
  await act(async () => { fireEvent.error(audio); });
  expect(audio.getAttribute('src')).toBe(original);
  expect(screen.getByTestId('error').textContent).toBe('');
  expect(vi.mocked(HTMLMediaElement.prototype.play).mock.calls.length).toBe(plays + 1);
  await act(async () => { fireEvent.error(audio); });
  expect(screen.getByTestId('error').textContent).toBe('This audio is unavailable. Try another song.');
});

it('never contacts the external provider after a verified stored song fails', async () => {
  migration.verified = true;
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
  vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
  render(<MusicPlayerProvider><Controls /></MusicPlayerProvider>);
  fireEvent.click(screen.getByRole('button', { name: 'Play song' }));
  const audio = document.querySelector('audio');
  if (!audio) throw new Error('No audio element');
  await act(async () => { fireEvent.error(audio); });
  expect(audio.getAttribute('src')).toBe(cloudflareSongUrl(original));
  expect(screen.getByTestId('error').textContent).toBe('This audio is unavailable. Try another song.');
});

it('keeps an unlisted Howwe track on Cloudflare when playback fails', async () => {
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
  vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
  const source = 'https://www.howwe.ug/_fxs_/_upls_/_sngs_/unlisted.mp3';
  function HowweControls() {
    const player = useMusicPlayer();
    return <><button onClick={() => player.playTrack({ id: '123-0', artistId: 'artist', title: 'Track', artist: 'Artist', cover: '', audioUrl: source })}>Play Howwe</button><p data-testid="error">{player.error}</p></>;
  }
  render(<MusicPlayerProvider><HowweControls /></MusicPlayerProvider>);
  fireEvent.click(screen.getByRole('button', { name: 'Play Howwe' }));
  const audio = document.querySelector('audio');
  if (!audio) throw new Error('No audio element');
  await act(async () => { fireEvent.error(audio); });
  expect(audio.getAttribute('src')).toBe(cloudflareSongUrl(source));
  expect(screen.getByTestId('error').textContent).toBe('This audio is unavailable. Try another song.');
});
