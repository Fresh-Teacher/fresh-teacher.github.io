import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MediaPlayerInstance } from '@vidstack/react';
import { exitExternalVideoWindow, registerPresentationPlayer, registerVideoHost, stopVideoPresentation, toggleExternalVideoWindow } from '@/lib/freshflix/video-pip';
import { attachVideo, closeDock, peekDock, stepDockChannel, switchDockChannel } from '@/lib/freshflix/video-dock';
import { defaultLiveTvChannel, liveTvChannels } from '@/lib/freshflix/live-tv';

const disposers: (() => void)[] = [];
afterEach(() => { closeDock(); for (const dispose of disposers.splice(0)) dispose(); vi.unstubAllGlobals(); });
function setup() {
  const host = document.createElement('div');
  const video = document.createElement('video'); host.append(video); document.body.append(host);
  const externalDocument = document.implementation.createHTMLDocument();
  const external = { document: externalDocument, close: vi.fn(), addEventListener: vi.fn() };
  const requestWindow = vi.fn().mockResolvedValue(external);
  vi.stubGlobal('documentPictureInPicture', { requestWindow });
  const playback = { paused: false, state: { pictureInPicture: false }, pause: vi.fn(), play: vi.fn().mockResolvedValue(undefined), exitPictureInPicture: vi.fn().mockResolvedValue(undefined) };
  disposers.push(registerVideoHost(host), registerPresentationPlayer(playback as unknown as MediaPlayerInstance), () => host.remove());
  return { host, video, external, playback, requestWindow };
}
describe('one linked external video window', () => {
  it('moves the same video into Picture in Picture and restores it without creating another media node', async () => {
    const { host, video, external, playback } = setup();
    await toggleExternalVideoWindow();
    expect(external.document.querySelector('video')).toBe(video);
    expect(playback.play).toHaveBeenCalledTimes(1);
    exitExternalVideoWindow();
    expect(host.parentNode).toBe(document.body);
    expect(document.querySelector('video')).toBe(video);
    expect(external.close).toHaveBeenCalledTimes(1);
  });
  it('keeps a paused video paused when opening the external window', async () => {
    const { playback } = setup(); playback.paused = true;
    await toggleExternalVideoWindow();
    expect(playback.play).not.toHaveBeenCalled();
  });
  it('closing the app player pauses playback and closes its external window', async () => {
    const { playback, external } = setup();
    await toggleExternalVideoWindow();
    closeDock();
    expect(playback.pause).toHaveBeenCalledTimes(1);
    expect(external.close).toHaveBeenCalledTimes(1);
    expect(peekDock()).toBeNull();
  });
  it('closing the app player explicitly exits native Picture in Picture', () => {
    const { playback } = setup(); playback.state.pictureInPicture = true;
    stopVideoPresentation();
    expect(playback.exitPictureInPicture).toHaveBeenCalledTimes(1);
    expect(playback.pause).toHaveBeenCalledTimes(1);
  });
  it('does not open an orphaned window if the player is closed during the request', async () => {
    const { external, requestWindow } = setup();
    let resolve: ((value: typeof external) => void) | undefined;
    requestWindow.mockImplementation(() => new Promise<typeof external>(done => { resolve = done; }));
    const opening = toggleExternalVideoWindow();
    closeDock(); resolve?.(external); await opening;
    expect(external.close).toHaveBeenCalledTimes(1);
    expect(external.document.querySelector('video')).toBeNull();
  });
  it('switches channels after the guide unmounts without relying on its callbacks', () => {
    const slot = document.createElement('div');
    const staleCallback = vi.fn();
    const detach = attachVideo({ kind: 'live', channel: defaultLiveTvChannel, onError: vi.fn(), onChannelChange: staleCallback }, slot, '/freshflix/live', '/freshflix/live');
    detach(); switchDockChannel('tv-west');
    expect(peekDock()).toMatchObject({ kind: 'live', channel: { id: 'tv-west' }, href: '/freshflix/live?channel=tv-west', slot: null });
    expect(staleCallback).not.toHaveBeenCalled();
  });
  it('wraps next and previous channel controls through the catalog', () => {
    const first = liveTvChannels[0]; const last = liveTvChannels.at(-1);
    if (!first || !last) throw new Error('Expected the live TV catalog');
    attachVideo({ kind: 'live', channel: first, onError: vi.fn() }, document.createElement('div'), '/freshflix/live', '/freshflix/live');
    stepDockChannel(-1); expect(peekDock()).toMatchObject({ channel: { id: last.id } });
    stepDockChannel(1); expect(peekDock()).toMatchObject({ channel: { id: first.id } });
  });
});
