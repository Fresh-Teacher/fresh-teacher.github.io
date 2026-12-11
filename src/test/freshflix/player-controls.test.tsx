import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { MovieSeekButton } from '@/components/freshflix/MovieSeekButton';
import { LiveTvControls } from '@/components/freshflix/LiveTvControls';
import { defaultLiveTvChannel, liveTvChannels, loadTvCatalog } from '@/lib/freshflix/live-tv';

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
    fireEvent.click(screen.getByRole('button', { name: 'At live broadcast' }));
    expect(media.remote.seekToLiveEdge).not.toHaveBeenCalled();
  });
  it('switches to TV West from the channel tray without another play click', () => {
    const change = vi.fn();
    render(<LiveTvControls channel={defaultLiveTvChannel} onChannelChange={change} />);
    fireEvent.click(screen.getByRole('button', { name: 'Switch TV channel' }));
    const ugandaCount = liveTvChannels.filter(station => station.countryCode === 'UG').length;
    expect(screen.getAllByRole('button', { name: /^Watch / })).toHaveLength(Math.min(24, ugandaCount));
    expect(media.remote.pauseControls).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Watch TV West' }));
    expect(change).toHaveBeenCalledWith('tv-west');
    expect(screen.queryByRole('region', { name: 'TV channels' })).not.toBeInTheDocument();
    expect(media.remote.resumeControls).toHaveBeenCalledTimes(1);
  });
  it('reveals more tray channels without mounting the whole catalog', async () => {
    const all = await loadTvCatalog();
    const country = [...new Set(all.map(station => station.countryCode))].find(code => all.filter(station => station.countryCode === code).length > 24);
    const start = all.find(station => station.countryCode === country);
    if (!start) throw new Error('No country has more than 24 channels');
    render(<LiveTvControls channel={start} channels={all} onChannelChange={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Switch TV channel' }));
    expect(screen.getAllByRole('button', { name: /^Watch / })).toHaveLength(24);
    fireEvent.click(screen.getByRole('button', { name: 'More channels' }));
    const mounted = screen.getAllByRole('button', { name: /^Watch / }).length;
    expect(mounted).toBeGreaterThan(24);
    expect(mounted).toBeLessThan(all.length);
  }, 30000);
  it('closes the tray with Escape and restores the switcher focus', () => {
    render(<LiveTvControls channel={defaultLiveTvChannel} onChannelChange={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Switch TV channel' }));
    fireEvent.keyDown(screen.getByRole('region', { name: 'TV channels' }), { key: 'Escape' });
    expect(screen.queryByRole('region', { name: 'TV channels' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Switch TV channel' })).toHaveFocus();
  });
});