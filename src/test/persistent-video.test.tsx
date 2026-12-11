import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen } from '@testing-library/react';
import { useEffect } from 'react';
import { FloatingVideoDock } from '@/components/freshflix/FloatingVideoDock';
import { attachVideo, closeDock, peekDock, type VideoSelection } from '@/lib/freshflix/video-dock';
import { defaultLiveTvChannel } from '@/lib/freshflix/live-tv';

const state = vi.hoisted(() => ({ path: '/freshflix/movie/1', mounts: 0, unmounts: 0 }));
vi.mock('@tanstack/react-router', () => ({
  useLocation: ({ select }: { select: (location: { pathname: string }) => string }) => select({ pathname: state.path }),
  useRouter: () => ({ history: { push: vi.fn() } }),
}));
vi.mock('@/components/freshflix/MoviePlayer', () => ({ MoviePlayback: () => <FakePlayback /> }));
vi.mock('@/components/freshflix/LiveTvPlayer', () => ({ LiveTvPlayback: () => <FakePlayback /> }));
function FakePlayback() {
  useEffect(() => { state.mounts++; return () => { state.unmounts++; }; }, []);
  return <video data-testid="persistent-media" />;
}
beforeEach(() => {
  state.path = '/freshflix/movie/1'; state.mounts = 0; state.unmounts = 0;
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
});
afterEach(() => { cleanup(); closeDock(); vi.unstubAllGlobals(); });
const movie: VideoSelection = { kind: 'movie', src: 'https://example.com/movie.mp4', title: 'Movie', youtube: false, onError: vi.fn() };
const live: VideoSelection = { kind: 'live', channel: defaultLiveTvChannel, onError: vi.fn() };

describe('uninterrupted root-owned video', () => {
  for (const [name, selection] of [['movie', movie], ['live TV', live]] as const) {
    it(`keeps the same ${name} media node mounted while leaving and returning`, async () => {
      const slot = document.createElement('div'); document.body.append(slot);
      const detach = attachVideo(selection, slot, state.path, state.path);
      const session = peekDock()?.session;
      const view = render(<FloatingVideoDock />);
      const media = await screen.findByTestId('persistent-media');
      act(() => { state.path = '/doc/example'; detach(); });
      view.rerender(<FloatingVideoDock />);
      expect(screen.getByTestId('persistent-media')).toBe(media);
      expect(state.mounts).toBe(1);
      expect(state.unmounts).toBe(0);
      expect(peekDock()?.session).toBe(session);
      act(() => { state.path = '/freshflix/movie/1'; attachVideo(selection, slot, state.path, state.path); });
      view.rerender(<FloatingVideoDock />);
      expect(screen.getByTestId('persistent-media')).toBe(media);
      expect(state.mounts).toBe(1);
      expect(state.unmounts).toBe(0);
      slot.remove();
    });
  }
  it('stops and removes playback when the mini-player is closed', async () => {
    const slot = document.createElement('div');
    attachVideo(movie, slot, state.path, state.path);
    render(<FloatingVideoDock />);
    await screen.findByTestId('persistent-media');
    act(closeDock);
    expect(screen.queryByTestId('persistent-media')).toBeNull();
    expect(state.unmounts).toBe(1);
  });
});