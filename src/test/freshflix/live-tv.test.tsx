import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState, type ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LiveTvGuide } from '@/components/freshflix/LiveTvGuide';
import LiveTvPlayer from '@/components/freshflix/LiveTvPlayer';
import { defaultLiveTvChannel, featuredLiveTvChannels, heroLiveTvChannels, filterLiveTvChannels, liveTvChannels, validateLiveTvSearch, type LiveTvSearch } from '@/lib/freshflix/live-tv';

const captured = vi.hoisted(() => ({ player: {} as Record<string, unknown>, layout: {} as Record<string, unknown> }));
vi.mock('@vidstack/react', () => ({
  Gesture: ({ event, action }: { event: string; action: string }) => <span data-testid="gesture" data-event={event} data-action={action} />,
  MediaPlayer: (props: Record<string, unknown> & { children: ReactNode }) => { captured.player = props; return <div data-testid="live-player">{props.children}</div>; },
  MediaProvider: ({ children }: { children: ReactNode }) => children,
  isHLSProvider: () => true,
  useMediaState: () => false,
  useMediaRemote: () => ({ pauseControls: vi.fn(), resumeControls: vi.fn(), seekToLiveEdge: vi.fn(), play: vi.fn() }),
}));
vi.mock('@vidstack/react/player/layouts/default', () => ({ DefaultVideoLayout: (props: Record<string, unknown>) => { captured.layout = props; return null; }, defaultLayoutIcons: {} }));
vi.mock('@tanstack/react-router', () => ({ Link: ({ children, className }: { children: ReactNode; className?: string }) => <a href="/freshflix/live" className={className}>{children}</a> }));
vi.mock('@/components/freshflix/VideoLoader', () => ({ VideoLoader: () => null }));

function GuideHarness({ initialSearch = {} }: { initialSearch?: LiveTvSearch }) {
  const [search, setSearch] = useState<LiveTvSearch>(initialSearch);
  return <LiveTvGuide search={search} onSearchChange={setSearch} />;
}

describe('public live television catalog', () => {
  it('features the five agreed regional flagships in the homepage carousel', () => {
    expect(heroLiveTvChannels.map(channel => channel.id)).toEqual(['bukedde-tv-1', 'tv-west', 'wan-luo-tv', 'tooro-tv', 'spark-tv']);
    expect(heroLiveTvChannels.filter(channel => channel.region === 'Central').map(channel => channel.name)).toEqual(['Bukedde TV 1', 'Spark TV']);
    expect(heroLiveTvChannels.filter(channel => channel.region === 'Western').map(channel => channel.name)).toEqual(['TV West', 'Tooro TV']);
    expect(heroLiveTvChannels.filter(channel => channel.region === 'Northern').map(channel => channel.name)).toEqual(['Wan Luo TV']);
  });
  it('uses unique HTTPS streams and artwork for every selectable channel', () => {
    expect(liveTvChannels).toHaveLength(16);
    expect(new Set(liveTvChannels.map(channel => channel.id)).size).toBe(16);
    expect(liveTvChannels.every(channel => channel.streamUrl.startsWith('https://') && channel.streamUrl.includes('.m3u8'))).toBe(true);
    expect(liveTvChannels.every(channel => channel.logo.startsWith('https://'))).toBe(true);
    expect(liveTvChannels.filter(channel => ['kbs-tv', 'spark-tv', 'fort-tv'].includes(channel.id)).map(channel => channel.name)).toEqual(['KBS TV', 'Spark TV', 'FORT TV']);
  });
  it('marks only Ark TV and Bukedde TV 2 as scheduled rather than continuous', () => {
    expect(liveTvChannels.filter(channel => channel.schedule === 'scheduled').map(channel => channel.id)).toEqual(['bukedde-tv-2', 'ark-tv']);
  });
  it('keeps regional browsing and the homepage shelf regionally representative', () => {
    expect(filterLiveTvChannels('', 'Northern').map(channel => channel.id)).toEqual(['wan-luo-tv']);
    expect(filterLiveTvChannels('', 'Western').length).toBe(5);
    expect(new Set(featuredLiveTvChannels.map(channel => channel.region))).toEqual(new Set(['Central', 'Western', 'Northern']));
  });
  it('searches names, cities and languages and filters faith channels', () => {
    expect(filterLiveTvChannels('tv west').map(channel => channel.id)).toEqual(['tv-west']);
    expect(filterLiveTvChannels('gulu').map(channel => channel.id)).toEqual(['wan-luo-tv']);
    expect(filterLiveTvChannels('rutooro').map(channel => channel.id)).toEqual(['tooro-tv', 'krc-tv', 'fort-tv']);
    expect(filterLiveTvChannels('', '', 'Faith').every(channel => channel.category === 'Faith')).toBe(true);
    expect(filterLiveTvChannels('not-a-channel')).toEqual([]);
  });
  it('keeps all URL filter fields optional', () => {
    expect(validateLiveTvSearch({})).toEqual({});
    expect(validateLiveTvSearch({ channel: 'tv-west', region: 'Western', q: '', other: 'ignored' })).toEqual({ channel: 'tv-west', region: 'Western' });
  });
});

describe('live television playback', () => {
  it('only reveals controls on a screen tap, without live seeking or pause gestures', () => {
    render(<LiveTvPlayer channel={defaultLiveTvChannel} onError={vi.fn()} />);
    expect(captured.layout['noGestures']).toBe(true);
    expect(screen.getAllByTestId('gesture').map(node => [node.dataset['event'], node.dataset['action']])).toEqual([['pointerup', 'toggle:controls']]);
  });
  afterEach(() => { vi.clearAllMocks(); vi.useRealTimers(); });
  it('configures the selected feed as live HLS without downloads', () => {
    render(<LiveTvPlayer channel={defaultLiveTvChannel} onError={vi.fn()} />);
    expect(captured.player['src']).toEqual({ src: defaultLiveTvChannel.streamUrl, type: 'application/x-mpegurl' });
    expect(captured.player['streamType']).toBe('live');
    expect(captured.player['autoPlay']).toBe(true);
    expect(captured.player['controls']).toBe(false);
  });
  it('reconnects once before reporting a fatal playback failure', () => {
    vi.useFakeTimers();
    const onError = vi.fn();
    render(<LiveTvPlayer channel={defaultLiveTvChannel} onError={onError} />);
    const fail = () => (captured.player['onError'] as () => void)();
    act(fail);
    expect(onError).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1000));
    act(fail);
    expect(onError).toHaveBeenCalledTimes(1);
    act(fail);
    expect(onError).toHaveBeenCalledTimes(1);
  });
  it('leaves manual Play available without retrying blocked autoplay recursively', () => {
    const onError = vi.fn();
    render(<LiveTvPlayer channel={defaultLiveTvChannel} onError={onError} />);
    const play = vi.fn().mockRejectedValue(new Error('Autoplay blocked'));
    const ref = captured.player['ref'] as { current: unknown };
    ref.current = { play, muted: false };
    act(() => (captured.player['onAutoPlayFail'] as () => void)());
    act(() => (captured.player['onAutoPlayFail'] as () => void)());
    expect(play).not.toHaveBeenCalled();
    expect(onError).not.toHaveBeenCalled();
  });
  it('reconnects stalled playback after 30 seconds and eventually shows recovery', () => {
    vi.useFakeTimers();
    const onError = vi.fn();
    render(<LiveTvPlayer channel={defaultLiveTvChannel} onError={onError} />);
    act(() => vi.advanceTimersByTime(29999));
    expect(onError).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1001));
    expect(onError).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(30000));
    expect(onError).toHaveBeenCalledTimes(1);
  });
  it('cancels the stall deadline when video starts playing', () => {
    vi.useFakeTimers();
    const onError = vi.fn();
    render(<LiveTvPlayer channel={defaultLiveTvChannel} onError={onError} />);
    act(() => (captured.player['onPlaying'] as () => void)());
    act(() => vi.advanceTimersByTime(61000));
    expect(onError).not.toHaveBeenCalled();
  });
  it('keeps a direct guide visit paused until the visitor presses Watch live', async () => {
    render(<GuideHarness />);
    expect(screen.queryByTestId('live-player')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Watch live' }));
    await waitFor(() => expect(screen.getByTestId('live-player')).toBeInTheDocument());
    expect(captured.player['src']).toEqual({ src: defaultLiveTvChannel.streamUrl, type: 'application/x-mpegurl' });
  });
  it('starts a channel link without a second Watch live click', async () => {
    render(<GuideHarness initialSearch={{ channel: 'tv-west' }} />);
    await waitFor(() => expect(captured.player['src']).toEqual({ src: 'https://stream.hydeinnovations.com/tvwest-flussonic/index.m3u8', type: 'application/x-mpegurl' }));
    expect(captured.player['autoPlay']).toBe(true);
  });
  it('does not start a default stream for an unknown channel link', () => {
    render(<GuideHarness initialSearch={{ channel: 'unknown-channel' }} />);
    expect(screen.queryByTestId('live-player')).not.toBeInTheDocument();
  });
  it('changes the selected channel through the same guide state', async () => {
    render(<GuideHarness />);
    fireEvent.click(screen.getByRole('button', { name: 'Select TV West' }));
    expect(screen.queryByRole('button', { name: 'Select TV West' })).not.toBeInTheDocument();
    await waitFor(() => expect(captured.player['src']).toEqual({ src: 'https://stream.hydeinnovations.com/tvwest-flussonic/index.m3u8', type: 'application/x-mpegurl' }));
  });
  it('starts another selected channel immediately while already watching', async () => {
    render(<GuideHarness initialSearch={{ channel: 'tv-west' }} />);
    await waitFor(() => expect(captured.player['title']).toBe('TV West live'));
    fireEvent.click(screen.getByRole('button', { name: 'Select Bukedde TV 1' }));
    await waitFor(() => expect(captured.player['src']).toEqual({ src: defaultLiveTvChannel.streamUrl, type: 'application/x-mpegurl' }));
    expect(captured.player['autoPlay']).toBe(true);
  });
  it('shows other channels instead of search on a channel page', () => {
    render(<GuideHarness initialSearch={{ channel: 'tv-west' }} />);
    expect(screen.getByRole('heading', { name: 'Other TV channels' })).toBeInTheDocument();
    expect(screen.queryByRole('searchbox', { name: 'Search TV channels' })).not.toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /^Select / })).toHaveLength(liveTvChannels.length - 1);
    expect(screen.getByRole('link', { name: 'View all channels' })).toBeInTheDocument();
  });
  it('filters the all-channels page with region and category dropdowns', () => {
    render(<GuideHarness />);
    expect(screen.getByRole('searchbox', { name: 'Search TV channels' })).toBeInTheDocument();
    fireEvent.change(screen.getByRole('combobox', { name: 'Category' }), { target: { value: 'Faith' } });
    const faith = filterLiveTvChannels('', '', 'Faith');
    expect(screen.getAllByRole('button', { name: /^Select / })).toHaveLength(faith.length);
  });
});
