import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createBrowserHistory, createRootRoute, createRoute, createRouter, Outlet, RouterProvider } from '@tanstack/react-router';
import { GlobalMusicPlayer, MusicPlayerProvider, useMusicPlayer } from '@/components/music/MusicPlayerProvider';

afterEach(() => { cleanup(); vi.restoreAllMocks(); });
it('Back minimises audio without navigating or replacing it; the next Back navigates', async () => {
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
  vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
  function PlayStation() {
    const player = useMusicPlayer();
    return <button onClick={() => player.playTrack({ id: 'station', artistId: 'live-radio', title: 'Station', artist: 'Kampala', cover: '', audioUrl: 'https://example.com/live', kind: 'radio', station: { frequency: '100.0 FM', location: 'Kampala', language: 'English', website: 'https://example.com/station' } })}>Start station</button>;
  }
  const root = createRootRoute({ staticData: { sitemap: false }, component: () => <MusicPlayerProvider><PlayStation /><GlobalMusicPlayer /><Outlet /></MusicPlayerProvider> });
  const home = createRoute({ staticData: { sitemap: false }, getParentRoute: () => root, path: '/', component: () => <p>Library</p> });
  const radio = createRoute({ staticData: { sitemap: false }, getParentRoute: () => root, path: '/radio', component: () => <p>Radio</p> });
  window.history.replaceState(null, '', '/');
  const history = createBrowserHistory({ window });
  history.push('/radio');
  const router = createRouter({ routeTree: root.addChildren([home, radio, ...['music', 'tv', 'tube', 'freshflix', 'games'].map(path => createRoute({ staticData: { sitemap: false }, getParentRoute: () => root, path: `/${path}`, component: () => <p>{path}</p> }))]), history, isServer: false });
  render(<RouterProvider router={router} />);
  await waitFor(() => expect(router.state.location.pathname).toBe('/radio'));
  fireEvent.click(await screen.findByRole('button', { name: 'Start station' }));
  await screen.findByRole('dialog');
  expect(screen.queryByRole('link', { name: 'Station official website' })).toBeNull();
  const audio = document.querySelector('audio');
  const loads = vi.mocked(HTMLMediaElement.prototype.load).mock.calls.length;
  const pauses = vi.mocked(HTMLMediaElement.prototype.pause).mock.calls.length;
  act(() => history.back());
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(history.location.pathname).toBe('/radio');
  expect(document.querySelector('audio')).toBe(audio);
  expect(vi.mocked(HTMLMediaElement.prototype.load).mock.calls.length).toBe(loads);
  expect(vi.mocked(HTMLMediaElement.prototype.pause).mock.calls.length).toBe(pauses);
  act(() => history.back());
  await waitFor(() => expect(router.state.location.pathname).toBe('/'));
  for (const path of ['/music', '/tv', '/tube', '/freshflix', '/games', '/radio']) {
    act(() => history.push(path));
    await waitFor(() => expect(router.state.location.pathname).toBe(path));
    expect(document.querySelector('audio')).toBe(audio);
    expect(vi.mocked(HTMLMediaElement.prototype.load).mock.calls.length).toBe(loads);
    expect(vi.mocked(HTMLMediaElement.prototype.pause).mock.calls.length).toBe(pauses);
  }
  history.destroy();
});