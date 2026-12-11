import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { MiniVideoControls } from '@/components/freshflix/MiniVideoControls';
import { VideoMediaSession, VideoPauseListener } from '@/components/freshflix/VideoMediaSession';
import { PAUSE_VIDEO_EVENT, pauseAllVideos } from '@/lib/playback';

const state = vi.hoisted(() => ({
  values: { paused: false, muted: false, canPictureInPicture: true, pictureInPicture: false } as Record<string, boolean>,
  player: { currentTime: 50, pause: vi.fn() },
  remote: { play: vi.fn(), pause: vi.fn(), seek: vi.fn() },
}));

vi.mock('@vidstack/react', () => ({
  PlayButton: (props: ComponentProps<'button'>) => <button {...props} />,
  MuteButton: (props: ComponentProps<'button'>) => <button {...props} />,
  PIPButton: (props: ComponentProps<'button'>) => <button {...props} />,
  useMediaState: (key: string) => state.values[key],
  useMediaPlayer: () => state.player,
  useMediaRemote: () => state.remote,
}));

describe('native video playback controls', () => {
  let setActionHandler: Mock<(action: MediaSessionAction, handler: MediaSessionActionHandler | null) => void>;
  let session: { metadata: { title: string } | null; playbackState: string; setActionHandler: typeof setActionHandler };

  beforeEach(() => {
    state.values = { paused: false, muted: false, canPictureInPicture: true, pictureInPicture: false };
    state.player.currentTime = 50;
    state.player.pause.mockReset();
    state.remote.play.mockReset(); state.remote.pause.mockReset(); state.remote.seek.mockReset();
    setActionHandler = vi.fn<(action: MediaSessionAction, handler: MediaSessionActionHandler | null) => void>();
    session = { metadata: null, playbackState: 'none', setActionHandler };
    Object.defineProperty(navigator, 'mediaSession', { configurable: true, value: session });
    vi.stubGlobal('MediaMetadata', class {
      title: string;
      constructor(init: MediaMetadataInit) { this.title = init.title ?? ''; }
    });
  });

  afterEach(() => {
    cleanup();
    Reflect.deleteProperty(navigator, 'mediaSession');
    vi.unstubAllGlobals();
  });

  it('shows Picture in Picture in the compact player when supported', () => {
    render(<MiniVideoControls />);
    expect(screen.getByRole('button', { name: 'Picture in Picture' })).toBeInTheDocument();
  });

  it('hides Picture in Picture when the browser cannot provide it', () => {
    state.values['canPictureInPicture'] = false;
    render(<MiniVideoControls />);
    expect(screen.queryByRole('button', { name: 'Picture in Picture' })).toBeNull();
  });

  it('cancels queued video autoplay through Vidstack when audio starts', () => {
    render(<VideoPauseListener />);
    window.dispatchEvent(new Event(PAUSE_VIDEO_EVENT));
    expect(state.player.pause).toHaveBeenCalledTimes(1);
  });

  it('cancels Vidstack play requests before pausing native video when radio starts', () => {
    const calls: string[] = [];
    state.player.pause.mockImplementation(() => { calls.push('vidstack'); });
    const video = document.createElement('video');
    const pause = vi.spyOn(video, 'pause').mockImplementation(() => { calls.push('native'); });
    document.body.append(video);
    render(<VideoPauseListener />);
    pauseAllVideos();
    expect(calls).toEqual(['vidstack', 'native']);
    expect(pause).toHaveBeenCalledTimes(1);
    video.remove();
  });

  it('connects movie title and lock-screen play, pause and seek controls', () => {
    render(<VideoMediaSession title="Khalifa 2" />);
    expect(session.metadata?.title).toBe('Khalifa 2');
    expect(session.playbackState).toBe('playing');
    const handlers = new Map<MediaSessionAction, MediaSessionActionHandler | null>();
    for (const [action, handler] of setActionHandler.mock.calls) handlers.set(action, handler);
    handlers.get('play')?.({ action: 'play' });
    handlers.get('pause')?.({ action: 'pause' });
    handlers.get('seekbackward')?.({ action: 'seekbackward', seekOffset: 15 });
    handlers.get('seekforward')?.({ action: 'seekforward', seekOffset: 10 });
    handlers.get('seekto')?.({ action: 'seekto', seekTime: 80 });
    expect(state.remote.play).toHaveBeenCalledTimes(1);
    expect(state.remote.pause).toHaveBeenCalledTimes(1);
    expect(state.remote.seek.mock.calls).toEqual([[35], [60], [80]]);
  });
});
