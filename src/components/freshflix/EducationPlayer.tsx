import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { AlertTriangle, ExternalLink, Play, RotateCcw, X } from 'lucide-react';
import { Button } from './ui/button';
import { VideoLoader } from './VideoLoader';
import { closePageDock, useDockItem } from '@/lib/freshflix/video-dock';
import type { EducationVideo } from '@/lib/freshflix/educational-videos';
const loadPlayer = () => import('./MoviePlayer');
const MoviePlayer = lazy(loadPlayer);
const warm = () => { void loadPlayer().catch(() => {}); };
const overlay = 'absolute inset-0 z-[36] flex flex-col items-center justify-center gap-2 overflow-y-auto bg-background/85 p-3 text-center text-sm text-foreground sm:p-6';
class PlaybackBoundary extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  override componentDidCatch() { this.props.onError(); }
  override render() { return this.state.failed ? null : this.props.children; }
}
/** Lessons share the movie player and its startup, slow-connection and failure states. */
export function EducationPlayer({ video }: { video: EducationVideo }) {
  const src = `https://www.youtube.com/watch?v=${video.id}`;
  const dock = useDockItem();
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const [slowLoading, setSlowLoading] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const startupTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const updateSlowLoading = (slow: boolean) => {
    if (!slow && startupTimer.current !== null) {
      clearTimeout(startupTimer.current);
      startupTimer.current = null;
    }
    setSlowLoading(slow);
  };
  // Start after hydration, like movies, so arriving from a thumbnail plays without another tap.
  useEffect(() => { setPlaying(true); }, []);
  useEffect(() => {
    if (dock?.kind === 'movie' && dock.src === src && dock.path === window.location.pathname) setPlaying(true);
  }, [dock?.session, src]);
  const active = playing && !failed;
  // Recovery remains available even if the player chunk itself stalls.
  useEffect(() => {
    if (!active) return;
    startupTimer.current = setTimeout(() => setSlowLoading(true), 20000);
    return () => {
      if (startupTimer.current !== null) clearTimeout(startupTimer.current);
      startupTimer.current = null;
    };
  }, [attempt, active]);
  const play = () => { setFailed(false); setSlowLoading(false); setAttempt(n => n + 1); setPlaying(true); };
  const fail = () => { closePageDock(window.location.pathname); setFailed(true); };
  const cancel = () => { closePageDock(window.location.pathname); setPlaying(false); setFailed(false); setSlowLoading(false); };
  const youtubeLink = (label: string) => <Button asChild variant="link" className="min-h-11 whitespace-normal">
    <a href={src} target="_blank" rel="noopener noreferrer"><ExternalLink />{label}</a>
  </Button>;
  return <div className="relative aspect-video w-full overflow-hidden bg-muted sm:rounded-lg">
    <img src={`https://i.ytimg.com/vi/${video.id}/mqdefault.jpg`} alt={video.title} className="absolute inset-0 h-full w-full object-cover" />
    {active ? <PlaybackBoundary key={attempt} onError={fail}><Suspense fallback={<VideoLoader />}>
      <MoviePlayer src={src} title={video.title} youtube onError={fail} onSlowLoadingChange={updateSlowLoading} />
    </Suspense></PlaybackBoundary> : !failed && <div className="absolute inset-0 flex flex-col items-center justify-end gap-3 bg-gradient-to-t from-background/90 via-background/25 to-transparent p-4 text-center">
      <Button className="min-h-11" onFocus={warm} onPointerDown={warm} onClick={play}><Play className="fill-current" />Play Video</Button>
    </div>}
    {active && slowLoading && <div className={overlay}>
      <p role="status">Connection seems slow</p>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button variant="secondary" size="sm" className="min-h-11" onClick={play}><RotateCcw />Retry Playback</Button>
        <Button variant="secondary" size="sm" className="min-h-11" onClick={cancel}><X />Cancel</Button>
        {youtubeLink('Open directly on YouTube')}
      </div>
    </div>}
    {failed && <div role="alert" className={overlay}>
      <p className="flex max-w-lg items-center gap-2"><AlertTriangle className="h-4 w-4 shrink-0 text-primary" />Playback failed. You can try watching on YouTube.</p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button size="sm" variant="secondary" className="min-h-11" onClick={cancel}><X />Cancel</Button>
        {youtubeLink('Watch on YouTube')}
        <Button size="sm" variant="secondary" className="min-h-11" onClick={play}><RotateCcw />Try again</Button>
      </div>
    </div>}
  </div>;
}
