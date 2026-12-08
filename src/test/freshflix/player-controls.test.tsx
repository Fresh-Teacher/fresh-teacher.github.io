import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { MovieSeekButton } from '@/components/freshflix/MovieSeekButton';
import { LiveTvControls } from '@/components/freshflix/LiveTvControls';
import { defaultLiveTvChannel, liveTvChannels } from '@/lib/freshflix/live-tv';

const media = vi.hoisted(() => ({
  state: { controlsVisible: true, liveEdge: true, paused: false, canPlay: true } as Record<string, boolean>,
  remote: { seekToLiveEdge: vi.fn(), play: vi.fn(), pauseControls: vi.fn(), resumeControls: vi.fn() },
  seek: vi.fn(),
}));
vi.mock('@vidstack/react', () => ({
  useMediaState: (key: string) => media.state[key],
  useMediaRemote: () => media.remote,
  SeekButton: ({ seconds, children, ...props }: { seconds: number; children: ReactNode }) =>
    <button {...props} onClick={() => media.seek(seconds)}>{children}</button>,
  Tooltip: {
    Root: ({ children }: { children: ReactNode }) => children,
    Trigger: ({ children }: { children: ReactNode }) => children,
    Content: () => null,
  },
}));
vi.mock('@vidstack/react/player/layouts/default', () => ({
  defaultLayoutIcons: {},
  DefaultVideoLayout: ({ slots }: { slots: Record<string, ReactNode> }) => <div>{slots['liveButton']}{slots['beforeFullscreenButton']}</div>,
}));

beforeEach(() => {
  vi.clearAllMocks();
  media.state = { controlsVisible: true, liveEdge: true, paused: false, canPlay: true };
  Element.prototype.scrollIntoView = vi.fn();
});

describe('movie ten-second controls', () => {
  it('requests a ten-second rewind', () => {
    render(<MovieSeekButton seconds={-10} />);
    fireEvent.click(screen.getByRole('button', { name: 'Rewind 10 seconds' }));
    expect(media.seek).toHaveBeenCalledWith(-10);
  });
  it('requests a ten-second skip forward', () => {
    render(<MovieSeekButton seconds={10} />);
    fireEvent.click(screen.getByRole('button', { name: 'Forward 10 seconds' }));
    expect(media.seek).toHaveBeenCalledWith(10);
  });
});

describe('live broadcast controls', () => {
  it('returns a paused broadcast to the live edge and resumes playback', () => {
    media.state['paused'] = true;
    media.state['liveEdge'] = false;
    render(<LiveTvControls channel={defaultLiveTvChannel} onChannelChange={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Return to live broadcast' }));
    expect(media.remote.seekToLiveEdge).toHaveBeenCalledTimes(1);
    expect(media.remote.play).toHaveBeenCalledTimes(1);
  });
  it('prevents returning to live before the stream is ready', () => {
    media.state['canPlay'] = false;
    render(<LiveTvControls channel={defaultLiveTvChannel} />);
    fireEvent.click(screen.getByRole('button'));
    expect(media.remote.seekToLiveEdge).not.toHaveBeenCalled();
  });
  it('switches to TV West from the complete channel tray without another play click', () => {
    const change = vi.fn();
    render(<LiveTvControls channel={defaultLiveTvChannel} onChannelChange={change} />);
    fireEvent.click(screen.getByRole('button', { name: 'Switch TV channel' }));
    expect(screen.getAllByRole('button', { name: /^Watch / })).toHaveLength(liveTvChannels.length);
    expect(media.remote.pauseControls).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Watch TV West' }));
    expect(change).toHaveBeenCalledWith('tv-west');
    expect(screen.queryByRole('region', { name: 'TV channels' })).not.toBeInTheDocument();
    expect(media.remote.resumeControls).toHaveBeenCalledTimes(1);
  });
  it('closes the tray with Escape and restores the switcher focus', () => {
    render(<LiveTvControls channel={defaultLiveTvChannel} onChannelChange={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Switch TV channel' }));
    fireEvent.keyDown(screen.getByRole('region', { name: 'TV channels' }), { key: 'Escape' });
    expect(screen.queryByRole('region', { name: 'TV channels' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Switch TV channel' })).toHaveFocus();
  });
});