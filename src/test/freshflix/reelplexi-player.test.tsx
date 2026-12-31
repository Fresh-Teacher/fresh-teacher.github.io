import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { ReelplexiPlaybackPanel } from '@/components/freshflix/ReelplexiPlayer';
import { isReelplexiMovie, nextReelplexiStage, reelplexiCardId } from '@/lib/freshflix/reelplexi';
vi.mock('@/lib/freshflix/reelplexi.functions', () => ({ getReelplexiPlayback: vi.fn() }));
vi.mock('@/components/freshflix/MoviePlayer', () => ({ default: ({ src, title, onError }: { src: string; title: string; onError: () => void }) => <video src={src} title={title} onError={onError} /> }));
it('keeps Cloud identities distinct from bundled and Studio movies', () => {
  expect(reelplexiCardId(12)).toBe(-30_000_000_012);
  expect(isReelplexiMovie(-30_000_000_012)).toBe(true);
  expect(isReelplexiMovie(-20_000_000_012)).toBe(false);
  expect(isReelplexiMovie(-4_300_000_000)).toBe(false);
});
it('allows one refresh then embed then stops', () => {
  expect(nextReelplexiStage('direct')).toBe('refresh');
  expect(nextReelplexiStage('refresh')).toBe('embed');
  expect(nextReelplexiStage('embed')).toBe('failed');
});
it('refreshes once and falls back to a hosted player after a second direct failure', async () => {
  const resolve = vi.fn().mockResolvedValueOnce({ status: 'ready', mode: 'stream', url: 'https://example.com/first.mp4' })
    .mockResolvedValueOnce({ status: 'ready', mode: 'stream', url: 'https://example.com/fresh.mp4' })
    .mockResolvedValueOnce({ status: 'ready', mode: 'embed', url: 'https://example.com/embed?token=test' });
  render(<ReelplexiPlaybackPanel title="Test movie" resolve={resolve} />);
  fireEvent.error(await screen.findByTitle('Test movie'));
  await waitFor(() => expect(screen.getByTitle('Test movie')).toHaveAttribute('src', 'https://example.com/fresh.mp4'));
  fireEvent.error(screen.getByTitle('Test movie'));
  expect(await screen.findByTitle('Test movie hosted player')).toHaveAttribute('src', 'https://example.com/embed?token=test');
  expect(resolve.mock.calls).toEqual([['stream'], ['stream'], ['embed']]);
  fireEvent.error(screen.getByTitle('Test movie hosted player'));
  expect(await screen.findByRole('alert')).toHaveTextContent('Playback failed');
  expect(resolve).toHaveBeenCalledTimes(3);
});
it('does not make repeated requests while signing is pending', async () => {
  const resolve = vi.fn().mockResolvedValue({ status: 'pending', message: 'Connection pending' });
  render(<ReelplexiPlaybackPanel title="Test movie" resolve={resolve} />);
  expect(await screen.findByRole('status')).toHaveTextContent('Connection pending');
  expect(resolve).toHaveBeenCalledTimes(1);
  expect(screen.queryByTitle('Test movie')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Retry Playback' }));
  await waitFor(() => expect(resolve).toHaveBeenCalledTimes(2));
});
it('ignores a late result after the player is removed', async () => {
  let complete!: (value: unknown) => void;
  const resolve = vi.fn(() => new Promise<any>(done => { complete = done; }));
  const view = render(<ReelplexiPlaybackPanel title="Test movie" resolve={resolve} />);
  view.unmount();
  complete({ status: 'ready', mode: 'stream', url: 'https://example.com/late.mp4' });
  expect(screen.queryByTitle('Test movie')).toBeNull();
});
