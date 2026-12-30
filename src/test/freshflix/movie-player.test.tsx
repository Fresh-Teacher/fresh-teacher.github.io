import { act, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MoviePlayback as MoviePlayer } from "@/components/freshflix/MoviePlayer";
import { PAUSE_VIDEO_EVENT } from '@/lib/playback';

const captured = vi.hoisted(() => ({ player: {} as Record<string, unknown>, layout: {} as Record<string, unknown>, renderLayout: vi.fn() }));
vi.mock("@vidstack/react", () => ({
  Gesture: ({ event, action }: { event: string; action: string }) => <span data-testid="gesture" data-event={event} data-action={action} />,
  MediaPlayer: (props: Record<string, unknown> & { children: ReactNode; onContextMenu: React.MouseEventHandler; onError: React.ReactEventHandler }) => {
    captured.player = props;
    return <div data-testid="player" onContextMenu={props.onContextMenu} onError={props.onError}>{props.children}</div>;
  },
  MediaProvider: ({ children }: { children: ReactNode }) => children,
  Poster: () => null,
  useMediaPlayer: () => null,
  useMediaRemote: () => ({ play: vi.fn(), pause: vi.fn(), seek: vi.fn() }),
  useMediaState: () => false,
  isVideoProvider: (provider: unknown) => Boolean(provider && typeof provider === "object" && "video" in provider),
  isHLSProvider: (provider: unknown) => Boolean(provider && typeof provider === "object" && "library" in provider),
}));
vi.mock("@vidstack/react/player/layouts/default", () => ({
  defaultLayoutIcons: {},
  DefaultVideoLayout: (props: Record<string, unknown>) => { captured.layout = props; captured.renderLayout(); return null; },
}));

describe("Vidstack playback configuration", () => {
  afterEach(() => vi.useRealTimers());

  function playerEvent(name: string) {
    const handler = captured.player[name];
    if (typeof handler !== "function") throw new Error(`Missing ${name} handler`);
    act(() => handler());
  }

  it("delays startup feedback and clears it when playback becomes ready", () => {
    vi.useFakeTimers();
    render(<MoviePlayer src="https://example.com/movie.mp4" title="Movie" onError={vi.fn()} />);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(149));
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByRole("status")).toBeInTheDocument();
    playerEvent("onCanPlay");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("shows feedback during buffering and clears it when playing resumes", () => {
    vi.useFakeTimers();
    render(<MoviePlayer src="https://example.com/movie.mp4" title="Movie" onError={vi.fn()} />);
    playerEvent("onPlaying");
    playerEvent("onWaiting");
    act(() => vi.advanceTimersByTime(150));
    expect(screen.getByRole("status")).toBeInTheDocument();
    playerEvent("onPlaying");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it.each(["onPause", "onEnded", "onError"])("clears loading feedback on %s", (event) => {
    vi.useFakeTimers();
    const onError = vi.fn();
    render(<MoviePlayer src="https://example.com/movie.mp4" title="Movie" onError={onError} />);
    act(() => vi.advanceTimersByTime(150));
    expect(screen.getByRole("status")).toBeInTheDocument();
    playerEvent(event);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(onError).toHaveBeenCalledTimes(event === "onError" ? 1 : 0);
  });

  it("loads immediately once mounted after a tap and requests metadata", () => {
    render(<MoviePlayer src="https://example.com/movie.mp4" title="Movie" onError={vi.fn()} />);
    expect(captured.player['load']).toBe("eager");
    expect(captured.player['preload']).toBe("metadata");
  });
  it('revokes delayed movie autoplay when radio starts', () => {
    render(<MoviePlayer src="https://example.com/movie.mp4" title="Movie" onError={vi.fn()} />);
    expect(captured.player['autoPlay']).toBe(true);
    act(() => window.dispatchEvent(new Event(PAUSE_VIDEO_EVENT)));
    expect(captured.player['autoPlay']).toBe(false);
  });
  it("uses screen taps only for controls and double taps for ten-second movie seeks", () => {
    render(<MoviePlayer src="https://example.com/movie.mp4" title="Movie" onError={vi.fn()} />);
    expect(captured.layout['noGestures']).toBe(true);
    expect(screen.getAllByTestId('gesture').map(node => [node.dataset['event'], node.dataset['action']])).toEqual([
      ['pointerup', 'toggle:controls'], ['dblpointerup', 'seek:-10'], ['dblpointerup', 'seek:10'],
    ]);
  });
  it("disables native and download controls and suppresses the context menu", () => {
    render(<MoviePlayer src="https://example.com/movie.mp4" title="Movie" onError={vi.fn()} />);
    expect(captured.player['controls']).toBe(false);
    expect(captured.layout['download']).toBeUndefined();
    expect(captured.layout['slots']).toMatchObject({ downloadButton: null, bufferingIndicator: null });
    expect(fireEvent.contextMenu(screen.getByTestId("player"))).toBe(false);
    const video = document.createElement("video");
    const configure = captured.player['onProviderChange'];
    if (typeof configure !== "function") throw new Error("Missing provider configuration");
    configure({ video });
    expect(video.getAttribute("controlsList")).toBe("nodownload");
    expect(video.controls).toBe(false);
    expect(video.playsInline).toBe(true);
  });

  it("explicitly treats extensionless catalog URLs as MP4", () => {
    render(<MoviePlayer src="https://example.com/downloadmp4.php?file=movie" title="Movie" onError={vi.fn()} />);
    expect(captured.player['src']).toEqual({ src: "https://example.com/downloadmp4.php?file=movie", type: "video/mp4" });
  });

  it('uses adaptive HLS sources so provider quality choices can be selected', () => {
    render(<MoviePlayer src="https://example.com/movie.m3u8?token=public" title="Movie" onError={vi.fn()} />);
    expect(captured.player['src']).toEqual({ src: 'https://example.com/movie.m3u8?token=public', type: 'application/x-mpegurl' });
    const configure = captured.player['onProviderChange'];
    if (typeof configure !== 'function') throw new Error('Missing provider configuration');
    const provider = { library: null };
    configure(provider);
    expect(provider.library).toBeTypeOf('function');
  });

  it('retries blocked audible autoplay muted without requiring a Play Movie click', async () => {
    render(<MoviePlayer src="https://example.com/movie.mp4" title="Movie" onError={vi.fn()} />);
    const instance = { muted: false, play: vi.fn().mockResolvedValue(undefined) };
    const ref = captured.player['ref'];
    if (!ref || typeof ref !== 'object') throw new Error('Missing player ref');
    Object.assign(ref, { current: instance });
    playerEvent('onAutoPlayFail');
    expect(instance.muted).toBe(true);
    expect(instance.play).toHaveBeenCalledTimes(1);
  });

  it('does not restart movie autoplay after radio takes over', () => {
    render(<MoviePlayer src="https://example.com/movie.mp4" title="Movie" onError={vi.fn()} />);
    const instance = { muted: false, play: vi.fn().mockResolvedValue(undefined) };
    const ref = captured.player['ref'];
    if (!ref || typeof ref !== 'object') throw new Error('Missing player ref');
    Object.assign(ref, { current: instance });
    act(() => window.dispatchEvent(new Event(PAUSE_VIDEO_EVENT)));
    playerEvent('onAutoPlayFail');
    expect(instance.play).not.toHaveBeenCalled();
  });

  it("passes YouTube URLs to the YouTube provider and forwards playback errors", () => {
    const onError = vi.fn();
    render(<MoviePlayer src="https://www.youtube.com/watch?v=abc123" youtube title="Trailer" onError={onError} />);
    expect(captured.player['src']).toBe("https://www.youtube.com/watch?v=abc123");
    const forwardError = captured.player['onError'];
    if (typeof forwardError !== "function") throw new Error("Missing playback error handler");
    act(() => forwardError({ code: 4, message: "Unavailable" }));
    expect(onError).toHaveBeenCalledTimes(1);
  });
  it('automatically routes full movie YouTube links to the YouTube provider', () => {
    render(<MoviePlayer src="https://www.youtube.com/embed/N502hwrSqPs" title="Full movie" onError={vi.fn()} />);
    expect(captured.player['src']).toBe('https://www.youtube.com/watch?v=N502hwrSqPs');
  });

  it("offers help after 20 seconds without failing or stopping a slow YouTube trailer", () => {
    vi.useFakeTimers();
    const onError = vi.fn();
    const onSlowLoadingChange = vi.fn();
    render(<MoviePlayer src="https://www.youtube.com/watch?v=abc123" youtube title="Trailer" onError={onError} onSlowLoadingChange={onSlowLoadingChange} />);
    act(() => vi.advanceTimersByTime(19999));
    expect(onError).not.toHaveBeenCalled();
    expect(onSlowLoadingChange).not.toHaveBeenCalledWith(true);
    expect(screen.getByRole("status")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));
    expect(onSlowLoadingChange).toHaveBeenLastCalledWith(true);
    act(() => vi.advanceTimersByTime(55000));
    expect(onError).not.toHaveBeenCalled();
    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(screen.getByTestId("player")).toBeInTheDocument();
  });

  it.each(["onPlaying", "onCanPlay", "onPause", "onEnded"])("clears delayed YouTube help on %s", (event) => {
    vi.useFakeTimers();
    const onError = vi.fn();
    const onSlowLoadingChange = vi.fn();
    render(<MoviePlayer src="https://www.youtube.com/watch?v=abc123" youtube title="Trailer" onError={onError} onSlowLoadingChange={onSlowLoadingChange} />);
    act(() => vi.advanceTimersByTime(20000));
    expect(onSlowLoadingChange).toHaveBeenLastCalledWith(true);
    playerEvent(event);
    expect(onSlowLoadingChange).toHaveBeenLastCalledWith(false);
    act(() => vi.advanceTimersByTime(60000));
    expect(onSlowLoadingChange).toHaveBeenLastCalledWith(false);
    expect(screen.getByTestId("player")).toBeInTheDocument();
    expect(onError).not.toHaveBeenCalled();
  });

  it("cancels delayed help when YouTube is ready before 20 seconds", () => {
    vi.useFakeTimers();
    const onSlowLoadingChange = vi.fn();
    render(<MoviePlayer src="https://www.youtube.com/watch?v=abc123" youtube title="Trailer" onError={vi.fn()} onSlowLoadingChange={onSlowLoadingChange} />);
    act(() => vi.advanceTimersByTime(1000));
    playerEvent("onCanPlay");
    act(() => vi.advanceTimersByTime(30000));
    expect(onSlowLoadingChange).not.toHaveBeenCalledWith(true);
  });

  it("also offers delayed recovery for slow MP4 movies without failing them", () => {
    vi.useFakeTimers();
    const onError = vi.fn();
    const onSlowLoadingChange = vi.fn();
    render(<MoviePlayer src="https://example.com/movie.mp4" title="Movie" onError={onError} onSlowLoadingChange={onSlowLoadingChange} />);
    act(() => vi.advanceTimersByTime(30000));
    expect(onError).not.toHaveBeenCalled();
    expect(onSlowLoadingChange).toHaveBeenLastCalledWith(true);
    playerEvent("onPlaying");
    expect(onSlowLoadingChange).toHaveBeenLastCalledWith(false);
  });

  it("cancels delayed YouTube help on unmount", () => {
    vi.useFakeTimers();
    const onError = vi.fn();
    const onSlowLoadingChange = vi.fn();
    const { unmount } = render(<MoviePlayer src="https://www.youtube.com/watch?v=abc123" youtube title="Trailer" onError={onError} onSlowLoadingChange={onSlowLoadingChange} />);
    unmount();
    act(() => vi.advanceTimersByTime(30000));
    expect(onError).not.toHaveBeenCalled();
    expect(onSlowLoadingChange).not.toHaveBeenCalledWith(true);
  });

  it("reports a real YouTube error only once and cancels delayed help", () => {
    vi.useFakeTimers();
    const onError = vi.fn();
    const onSlowLoadingChange = vi.fn();
    render(<MoviePlayer src="https://www.youtube.com/watch?v=abc123" youtube title="Trailer" onError={onError} onSlowLoadingChange={onSlowLoadingChange} />);
    playerEvent("onError");
    playerEvent("onError");
    act(() => vi.advanceTimersByTime(30000));
    expect(onError).toHaveBeenCalledTimes(1);
    expect(onSlowLoadingChange).not.toHaveBeenCalledWith(true);
  });

  it("resets delayed help when switching from a slow trailer to an MP4", () => {
    vi.useFakeTimers();
    const onError = vi.fn();
    const onSlowLoadingChange = vi.fn();
    const { rerender } = render(<MoviePlayer src="https://www.youtube.com/watch?v=abc123" youtube title="Trailer" onError={onError} onSlowLoadingChange={onSlowLoadingChange} />);
    act(() => vi.advanceTimersByTime(20000));
    expect(onSlowLoadingChange).toHaveBeenLastCalledWith(true);
    rerender(<MoviePlayer src="https://example.com/movie.mp4" title="Movie" onError={onError} onSlowLoadingChange={onSlowLoadingChange} />);
    act(() => vi.advanceTimersByTime(19999));
    expect(onSlowLoadingChange).toHaveBeenLastCalledWith(false);
    expect(onError).not.toHaveBeenCalled();
  });

  it("uses the same custom controls for trailers without native YouTube controls", () => {
    captured.renderLayout.mockClear();
    render(<MoviePlayer src="https://www.youtube.com/watch?v=abc123" youtube title="Trailer" onError={vi.fn()} />);
    expect(captured.player['controls']).toBe(false);
    expect(captured.renderLayout).toHaveBeenCalledTimes(1);
    expect(captured.layout['noGestures']).toBe(true);
    expect(captured.layout['slots']).toMatchObject({ downloadButton: null, bufferingIndicator: null });
  });

  it("does not start a separate poster download during playback startup", () => {
    render(<MoviePlayer src="https://example.com/movie.mp4" title="Movie" onError={vi.fn()} />);
    expect(captured.player['posterLoad']).toBe("custom");
    expect(captured.player['poster']).toBeUndefined();
  });

  it("clears the startup loader when autoplay is blocked so the controls remain usable", () => {
    vi.useFakeTimers();
    const onError = vi.fn();
    const onSlowLoadingChange = vi.fn();
    render(<MoviePlayer src="https://example.com/movie.mp4" title="Movie" onError={onError} onSlowLoadingChange={onSlowLoadingChange} />);
    playerEvent("onAutoPlayFail");
    act(() => vi.advanceTimersByTime(30000));
    expect(onSlowLoadingChange).not.toHaveBeenCalledWith(true);
    expect(onError).not.toHaveBeenCalled();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});