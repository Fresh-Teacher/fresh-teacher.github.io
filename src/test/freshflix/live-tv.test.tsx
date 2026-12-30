import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LiveTvGuide } from '@/components/freshflix/LiveTvGuide';
import { LiveTvPlayback as LiveTvPlayer } from '@/components/freshflix/LiveTvPlayer';
import { FloatingVideoDock } from '@/components/freshflix/FloatingVideoDock';
import { closeDock } from '@/lib/freshflix/video-dock';
import { PAUSE_VIDEO_EVENT } from '@/lib/playback';
import liveStatus from '@/data/live-status.json';
import { defaultLiveTvChannel, featuredLiveTvChannels, heroLiveTvChannels, filterLiveTvChannels, liveTvChannels, ugandaLiveTvChannels, liveTvCountryCounts, loadTvCatalog, validateLiveTvSearch, type LiveTvSearch } from '@/lib/freshflix/live-tv';

const captured = vi.hoisted(() => ({ player: {} as Record<string, unknown>, layout: {} as Record<string, unknown> }));
vi.mock('@vidstack/react', () => ({
  Gesture: ({ event, action }: { event: string; action: string }) => <span data-testid="gesture" data-event={event} data-action={action} />,
  MediaPlayer: (props: Record<string, unknown> & { children: ReactNode }) => { captured.player = props; return <div data-testid="live-player">{props.children}</div>; },
  MediaProvider: ({ children }: { children: ReactNode }) => children,
  isHLSProvider: () => true,
  isVideoProvider: () => false,
  useMediaPlayer: () => null,
  PlayButton: ({ children }: { children: ReactNode }) => <button>{children}</button>,
  MuteButton: ({ children }: { children: ReactNode }) => <button>{children}</button>,
  PIPButton: ({ children }: { children: ReactNode }) => <button>{children}</button>,
  useMediaState: () => false,
  useMediaRemote: () => ({ pauseControls: vi.fn(), resumeControls: vi.fn(), seekToLiveEdge: vi.fn(), play: vi.fn() }),
}));
vi.mock('@vidstack/react/player/layouts/default', () => ({ DefaultVideoLayout: (props: Record<string, unknown>) => { captured.layout = props; return null; }, defaultLayoutIcons: {} }));
vi.mock('@tanstack/react-router', () => ({
  Link: ({ children, className }: { children: ReactNode; className?: string }) => <a href="/freshflix/live" className={className}>{children}</a>,
  useLocation: ({ select }: { select: (location: { pathname: string }) => string }) => select({ pathname: window.location.pathname }),
  useRouter: () => ({ history: { push: vi.fn() } }),
}));
vi.mock('@/components/freshflix/VideoLoader', () => ({ VideoLoader: () => null }));

function GuideHarness({ initialSearch = {} }: { initialSearch?: LiveTvSearch }) {
  const [search, setSearch] = useState<LiveTvSearch>(initialSearch);
  return <><LiveTvGuide search={search} onSearchChange={setSearch} /><FloatingVideoDock /></>;
}

beforeEach(() => {
  captured.player = {};
  captured.layout = {};
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
});
afterEach(() => { cleanup(); closeDock(); vi.unstubAllGlobals(); });

describe('public live television catalog', () => {
  it('features the five agreed regional flagships in the homepage carousel', () => {
    expect(heroLiveTvChannels.map(channel => channel.id)).toEqual(['bukedde-tv-1', 'spark-tv', 'tv-west', 'tooro-tv', 'wan-luo-tv', 'iptv-AlJazeera.qa-2995', 'iptv-AkiliKids.ke-2900', 'iptv-RedBullTV.at-13725']);
    expect(heroLiveTvChannels.filter(channel => channel.region === 'Central').map(channel => channel.name)).toEqual(['Bukedde TV 1', 'Spark TV']);
    expect(heroLiveTvChannels.filter(channel => channel.region === 'Western').map(channel => channel.name)).toEqual(['TV West', 'Tooro TV']);
    expect(heroLiveTvChannels.filter(channel => channel.region === 'Northern').map(channel => channel.name)).toEqual(['Wan Luo TV']);
  });
  it('uses unique HTTPS streams and artwork for every selectable channel', async () => {
    const all = await loadTvCatalog();
    expect(ugandaLiveTvChannels).toHaveLength(16);
    expect(all.length).toBeGreaterThan(12000);
    expect(liveTvChannels.length).toBeLessThan(all.length);
    expect(new Set(all.map(channel => channel.id)).size).toBe(all.length);
    expect(all.every(channel => channel.streamUrl.startsWith('https://') && channel.streamUrl.includes('.m3u8'))).toBe(true);
    expect(all.every(channel => !channel.logo || channel.logo.startsWith('https://'))).toBe(true);
    expect(all.filter(channel => ['kbs-tv', 'spark-tv', 'fort-tv'].includes(channel.id)).map(channel => channel.name)).toEqual(['KBS TV', 'Spark TV', 'FORT TV']);
  }, 30000);
  it('marks Ark TV, Bukedde TV 2 and streams failing the link check as scheduled', () => {
    const failing = new Set(liveStatus.tv);
    const expected = ugandaLiveTvChannels.filter(channel => ['bukedde-tv-2', 'ark-tv'].includes(channel.id) || failing.has(channel.id)).map(channel => channel.id);
    expect(ugandaLiveTvChannels.filter(channel => channel.schedule === 'scheduled').map(channel => channel.id)).toEqual(expected);
  });
  it('keeps regional browsing and the homepage shelf regionally representative', () => {
    expect(filterLiveTvChannels('', 'Northern').map(channel => channel.id)).toEqual(['wan-luo-tv']);
    expect(filterLiveTvChannels('', 'Western').length).toBe(5);
    expect(new Set(featuredLiveTvChannels.map(channel => channel.region))).toEqual(new Set(['Central', 'Western', 'Northern']));
  });
  it('searches names, cities and languages and filters faith channels', () => {
    expect(filterLiveTvChannels('tv west', 'Western', '', 'UG').map(channel => channel.id)).toEqual(['tv-west']);
    expect(filterLiveTvChannels('gulu', 'Northern', '', 'UG').map(channel => channel.id)).toEqual(['wan-luo-tv']);
    expect(filterLiveTvChannels('rutooro').map(channel => channel.id)).toEqual(['tooro-tv', 'krc-tv', 'fort-tv']);
    expect(filterLiveTvChannels('', '', 'Faith').every(channel => channel.categories.includes('Faith'))).toBe(true);
    expect(filterLiveTvChannels('not-a-channel')).toEqual([]);
  });
  it('keeps all URL filter fields optional', () => {
    expect(validateLiveTvSearch({})).toEqual({});
    expect(validateLiveTvSearch({ channel: 'tv-west', region: 'Western', q: '', other: 'ignored' })).toEqual({ channel: 'tv-west', region: 'Western' });
  });
  it('includes uncapped country catalogs and searches country names', async () => {
    const all = await loadTvCatalog();
    const us = filterLiveTvChannels('', '', '', 'US', '', all);
    expect(us.length).toBeGreaterThan(100);
    expect(us.every(channel => channel.countryCode === 'US')).toBe(true);
    expect(liveTvCountryCounts.get('US')).toBe(us.length);
    expect(filterLiveTvChannels('United States', '', '', 'US', '', all)).toEqual(us);
    expect(filterLiveTvChannels('', '', '', 'all', '', all)).toHaveLength(all.length);
    expect(validateLiveTvSearch({ country: 'US' })).toEqual({ country: 'US' });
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
  it('revokes delayed startup and retry autoplay when radio starts', () => {
    vi.useFakeTimers();
    render(<LiveTvPlayer channel={defaultLiveTvChannel} onError={vi.fn()} />);
    expect(captured.player['autoPlay']).toBe(true);
    act(() => window.dispatchEvent(new Event(PAUSE_VIDEO_EVENT)));
    expect(captured.player['autoPlay']).toBe(false);
    act(() => (captured.player['onError'] as () => void)());
    act(() => vi.advanceTimersByTime(1000));
    expect(captured.player['autoPlay']).toBe(false);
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
    expect(screen.getAllByRole('button', { name: /^Select / })).toHaveLength(Math.min(24, filterLiveTvChannels('', '', '', 'UG').length - 1));
    expect(screen.getByRole('link', { name: 'View all channels' })).toBeInTheDocument();
  });
  it('filters the all-channels page with region and category dropdowns', () => {
    render(<GuideHarness />);
    expect(screen.getByRole('searchbox', { name: 'Search TV channels' })).toBeInTheDocument();
    fireEvent.change(screen.getByRole('combobox', { name: 'Category' }), { target: { value: 'Faith' } });
    const faith = filterLiveTvChannels('', '', 'Faith', 'UG');
    expect(screen.getAllByRole('button', { name: /^Select / })).toHaveLength(Math.min(24, faith.length));
  });
  it('browses international channels in incremental slices and resets search', () => {
    render(<GuideHarness />);
    fireEvent.change(screen.getByRole('combobox', { name: 'Country' }), { target: { value: 'all' } });
    expect(screen.getAllByRole('button', { name: /^Select / })).toHaveLength(24);
    fireEvent.click(screen.getByRole('button', { name: 'Show more channels' }));
    expect(screen.getAllByRole('button', { name: /^Select / })).toHaveLength(48);
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search TV channels' }), { target: { value: 'this-does-not-exist-123' } });
    expect(screen.queryAllByRole('button', { name: /^Select / })).toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: 'Reset filters' }));
    expect(screen.getAllByRole('button', { name: /^Select / })).toHaveLength(24);
  });
});
