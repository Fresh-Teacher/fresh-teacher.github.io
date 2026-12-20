import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MusicPlayerProvider, useMusicPlayer } from '@/components/music/MusicPlayerProvider';
import { cloudflareSongUrl } from '@/lib/cloudflare-media';

const original = 'https://www.howwe.ug/_fxs_/_upls_/_sngs_/nakupenda-1000voices-howwe-1545227742.mp3';
function Controls() {
  const player = useMusicPlayer();
  return <><button onClick={() => player.playTrack({ id: '19658-0', artistId: 'voices', title: 'Nakupenda', artist: '1000Voices', cover: '', audioUrl: original })}>Play song</button><p data-testid="error">{player.error}</p></>;
}

afterEach(() => { cleanup(); vi.restoreAllMocks(); });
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
