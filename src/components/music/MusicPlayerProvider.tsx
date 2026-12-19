import { createContext, useContext, useRef, useState, useEffect, useCallback, useMemo, type ReactNode } from 'react';
import { Link, useLocation, useBlocker } from '@tanstack/react-router';
import { Play, Pause, SkipBack, SkipForward, VolumeX, ListMusic, X, Shuffle, Repeat, Repeat1, ChevronDown, Music2, Gauge, Radio, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Content as DialogSurface, Overlay as DialogBackdrop } from '@radix-ui/react-dialog';
import { Dialog, DialogPortal, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Select, SelectTrigger, SelectContent, SelectItem } from '@/components/ui/select';
import type { MusicTrack } from '@/lib/music/types';
import { DownloadButton } from './DownloadButton';
import { EqualizerBars } from './EqualizerBars';
import { QueueDialog } from './QueueDialog';
import { artworkFallback, resolveArtwork } from '@/lib/music/artwork';
import { playbackFeatures } from '@/lib/music/playback-policy';
import { pauseAllVideos } from '@/lib/playback';
import { cloudflareSongUrl, isCloudflareOnlySong } from '@/lib/cloudflare-media';
export type { MusicTrack };
interface Player {
 queue: MusicTrack[]; currentTrack: MusicTrack | undefined; nextTrack: MusicTrack | undefined; currentIndex: number; isPlaying: boolean; isLoading: boolean;
 error: string;
 playTrack: (track: MusicTrack, queue?: MusicTrack[]) => void; addToQueue: (track: MusicTrack) => void;
 toggle: () => void; next: () => void; previous: () => void; seek: (time: number) => void; close: () => void;
 shuffle: boolean; setShuffle: (value: boolean) => void; repeat: boolean; setRepeat: (value: boolean) => void;
 volume: number; setVolume: (value: number) => void;
 playbackRate: number; setPlaybackRate: (value: number) => void;
 moveQueueTrack: (from: number, to: number) => void;
}
interface PlayerTimeline {
 time: number; duration: number; buffered: { start: number; end: number }[];
}
// Plan a complete shuffle once, so Up Next and playback always agree.
function shuffleIndices(length: number, current: number) {
 const remaining = Array.from({ length }, (_, i) => i).filter(i => i !== current);
 for (let i = remaining.length - 1; i > 0; i--) {
  const j = Math.floor(Math.random() * (i + 1));
  const a = remaining[i]; const b = remaining[j];
  if (a === undefined || b === undefined) continue;
  remaining[i] = b; remaining[j] = a;
 }
 return remaining;
}
const Context = createContext<Player | null>(null);
const TimelineContext = createContext<PlayerTimeline | null>(null);
/** Subscribe only where playback position or downloaded ranges are displayed. */
export function useMusicPlayerTimeline() {
 const timeline = useContext(TimelineContext);
 if (!timeline) throw new Error('Player timeline is unavailable');
 return timeline;
}
export function useMusicPlayer() {
 const player = useContext(Context);
 if (!player) throw new Error('Player is unavailable');
 return player;
}
export function MusicPlayerProvider({ children }: { children: ReactNode }) {
 const ref = useRef<HTMLAudioElement>(null);
 const [queue, setQueue] = useState<MusicTrack[]>([]);
 const [index, setIndex] = useState(-1);
 const [selection, setSelection] = useState(0);
 const [isPlaying, setPlaying] = useState(false);
 const [isLoading, setLoading] = useState(false);
 const [time, setTime] = useState(0);
 const [duration, setDuration] = useState(0);
 const [buffered, setBuffered] = useState<PlayerTimeline['buffered']>([]);
 const durationRef = useRef(duration);
 durationRef.current = duration;
 const [error, setError] = useState('');
 const [volume, setVolumeState] = useState(1);
 const [shuffle, setShuffleState] = useState(false);
 const [repeat, setRepeat] = useState(false);
 const [playbackRate, setPlaybackRateState] = useState(1);
 const wantsPlayback = useRef(false);
 const request = useRef(0);
 const history = useRef<number[]>([]);
 const [remaining, setRemaining] = useState<number[]>([]);
 const currentTrack = queue[index];
 const liveRef = useRef(false);
 liveRef.current = playbackFeatures(currentTrack).live;
 // Complete providers stay on storage; incomplete batches can hand over to their source.
 const [storedFailure, setStoredFailure] = useState('');
 const original = currentTrack?.audioUrl;
 const stored = original && !liveRef.current && storedFailure !== original ? cloudflareSongUrl(original) : null;
 const audioSrc = stored ?? original;
 const storedRef = useRef<{ original: string; stored: string } | null>(null);
 storedRef.current = stored && original ? { original, stored } : null;
 const handedOver = useRef('');
 const useOriginal = useCallback(() => {
  const current = storedRef.current;
  // The failure is reported twice (the element and the play request); both belong to the same handover.
  if (!current) return handedOver.current !== '' && ref.current?.getAttribute('src') === handedOver.current;
  if (isCloudflareOnlySong(current.original)) return false;
  storedRef.current = null;
  handedOver.current = current.stored;
  setStoredFailure(current.original);
  return true;
 }, []);
 const nextIndex = shuffle ? remaining[0] : index + 1 < queue.length ? index + 1 : undefined;
 const nextTrack = currentTrack ? repeat ? currentTrack : nextIndex === undefined ? undefined : queue[nextIndex] : undefined;
 const fail = useCallback(() => {
  wantsPlayback.current = false;
  setError(liveRef.current ? 'This station is currently unavailable. Retry or choose another station.' : 'This audio is unavailable. Try another song.');
  setPlaying(false);
  setLoading(false);
 }, []);
 const start = useCallback(() => {
  const audio = ref.current;
  if (!audio?.getAttribute('src')) return;
  const attempt = ++request.current;
  wantsPlayback.current = true;
  setError('');
  setLoading(audio.readyState < 3);
  void audio.play().then(() => {
   if (attempt === request.current && wantsPlayback.current && audio.readyState >= 3) setLoading(false);
  }).catch((cause: unknown) => {
   if (attempt !== request.current || !wantsPlayback.current) return;
   if (cause instanceof DOMException && cause.name === 'AbortError') return;
   if ((audio.error || (cause instanceof DOMException && cause.name === 'NotSupportedError')) && useOriginal()) return;
   fail();
  });
 }, [fail, useOriginal]);
 const select = useCallback((tracks: MusicTrack[], selected: number) => {
  if (!tracks[selected]?.audioUrl) return;
  ++request.current;
  wantsPlayback.current = false;
  ref.current?.pause();
  wantsPlayback.current = true;
  setError(''); setTime(0); setDuration(0); setBuffered([]); setPlaying(false); setLoading(true);
  setQueue(tracks); setIndex(selected); setSelection(value => value + 1);
 }, []);
 const playTrack = useCallback((track: MusicTrack, list?: MusicTrack[]) => {
  const live = playbackFeatures(track).live;
  const tracks = (live ? [track] : list ?? [track]).filter(song => song.audioUrl && song.kind === track.kind);
  const selected = tracks.findIndex(song => song.id === track.id && song.artistId === track.artistId);
  if (selected < 0) return;
  if (live) { setShuffleState(false); setRepeat(false); setPlaybackRateState(1); }
  history.current = [];
  setRemaining(shuffleIndices(tracks.length, selected));
  select(tracks, selected);
 }, [select]);
 const advance = useCallback((automatic = false) => {
  if (!currentTrack || !queue.length) return;
  if (automatic && nextIndex === undefined) {
   wantsPlayback.current = false; ++request.current;
   ref.current?.pause(); setPlaying(false); setLoading(false);
   return;
  }
  const cycle = shuffle && nextIndex === undefined ? shuffleIndices(queue.length, index) : remaining;
  const selected = nextIndex ?? (shuffle ? cycle[0] ?? index : 0);
  history.current.push(index);
  if (shuffle) setRemaining(cycle.filter(i => i !== selected));
  select(queue, selected);
 }, [currentTrack, queue, nextIndex, shuffle, index, remaining, select]);
 const seek = useCallback((value: number) => {
  if (liveRef.current) return;
  const audio = ref.current;
  const length = durationRef.current;
  if (!audio || !Number.isFinite(value) || !Number.isFinite(length) || length <= 0) return;
  const target = Math.max(0, Math.min(value, length));
  audio.currentTime = target; setTime(target);
 }, []);
 const previous = useCallback(() => {
  if (!currentTrack) return;
  if ((ref.current?.currentTime ?? 0) > 3) { seek(0); return; }
  const selected = shuffle ? (history.current.pop() ?? index) : (index - 1 + queue.length) % queue.length;
  if (shuffle && selected !== index) setRemaining(pending => [index, ...pending.filter(i => i !== index && i !== selected)]);
  select(queue, selected);
 }, [currentTrack, shuffle, index, queue, select, seek]);
 const toggle = useCallback(() => {
  const audio = ref.current;
  if (!audio || !currentTrack) return;
  if (wantsPlayback.current || !audio.paused) {
   wantsPlayback.current = false; ++request.current;
   audio.pause(); setPlaying(false); setLoading(false);
  } else { if (liveRef.current) audio.load(); start(); }
 }, [currentTrack, start]);
 // The most recently started medium wins: video pauses radio, and radio pauses video.
 useEffect(() => {
  const onPlay = (event: Event) => {
   const audio = ref.current;
   const media = event.target;
   if (!audio) return;
   if (media === audio) {
    pauseAllVideos();
    return;
   }
   if (!(media instanceof HTMLVideoElement)) return;
   if (!wantsPlayback.current && audio.paused) return;
   wantsPlayback.current = false; ++request.current;
   audio.pause(); setPlaying(false); setLoading(false);
  };
  document.addEventListener('play', onPlay, true);
  return () => document.removeEventListener('play', onPlay, true);
 }, []);
 const close = useCallback(() => {
  wantsPlayback.current = false; ++request.current;
  const audio = ref.current;
  if (audio) { audio.pause(); audio.removeAttribute('src'); audio.load(); }
  setQueue([]); setIndex(-1); setPlaying(false); setLoading(false); setTime(0); setDuration(0); setBuffered([]); setError('');
  history.current = []; setRemaining([]);
 }, []);
 const setShuffle = useCallback((value: boolean) => {
  if (liveRef.current) return;
  history.current = []; setRemaining(shuffleIndices(queue.length, index)); setShuffleState(value);
 }, [queue.length, index]);
 const moveQueueTrack = useCallback((from: number, to: number) => {
  if (!Number.isInteger(from) || !Number.isInteger(to) || from < 0 || to < 0 || from >= queue.length || to >= queue.length || from === to) return;
  const order = queue.map((_, i) => i);
  const [moved] = order.splice(from, 1);
  if (moved === undefined) return;
  order.splice(to, 0, moved);
  const tracks = order.flatMap(i => queue[i] ? [queue[i]] : []);
  // Index remapping keeps even duplicate queue entries and the playing audio intact.
  setIndex(order.indexOf(index)); setQueue(tracks);
  history.current = []; setRemaining([]); setShuffleState(false);
 }, [queue, index]);
 const setVolume = useCallback((value: number) => { if (Number.isFinite(value)) setVolumeState(Math.max(0, Math.min(1, value))); }, []);
 const setPlaybackRate = useCallback((value: number) => { if (!liveRef.current && [.5, .75, 1, 1.25, 1.5, 2].includes(value)) setPlaybackRateState(value); }, []);
 const updateBuffer = (audio: HTMLAudioElement) => {
  const ranges: PlayerTimeline['buffered'] = [];
  if (Number.isFinite(audio.duration) && audio.duration > 0) {
   for (let i = 0; i < audio.buffered.length; i++) {
    const start = Math.max(0, audio.buffered.start(i));
    const end = Math.min(audio.duration, audio.buffered.end(i));
    if (Number.isFinite(start) && Number.isFinite(end) && end > start) ranges.push({ start, end });
   }
  }
  setBuffered(ranges);
 };
 useEffect(() => {
  const audio = ref.current;
  if (!audio || !currentTrack || !wantsPlayback.current) return;
  audio.load(); audio.playbackRate = liveRef.current ? 1 : playbackRate; start();
 }, [audioSrc, selection, start]);
 // A loudness taper makes each slider step audible instead of crowding the loud end.
 useEffect(() => { if (ref.current) ref.current.volume = volume ** 2; }, [volume]);
 useEffect(() => { if (ref.current) ref.current.playbackRate = liveRef.current ? 1 : playbackRate; }, [playbackRate]);
 useEffect(() => {
  if (!currentTrack || currentTrack.kind !== 'radio' || !isLoading) return;
  const timeout = window.setTimeout(fail, 20000);
  return () => window.clearTimeout(timeout);
 }, [currentTrack, selection, isLoading, fail]);
 const addToQueue = useCallback((track: MusicTrack) => {
  if (liveRef.current || track.kind === 'radio') return;
  if (track.audioUrl) { setQueue(tracks => [...tracks, track]); setRemaining(pending => [...pending, queue.length]); }
 }, [queue.length]);
 const next = useCallback(() => advance(), [advance]);
 // Position changes must never invalidate song-list subscribers or action identities.
 const controls = useMemo<Player>(() => ({ queue, currentTrack, nextTrack, currentIndex: index, isPlaying, isLoading, error, playTrack,
  addToQueue, moveQueueTrack, toggle, next, previous, seek, close, shuffle, setShuffle, repeat, setRepeat, volume, setVolume, playbackRate, setPlaybackRate }),
  [queue, currentTrack, nextTrack, index, isPlaying, isLoading, error, playTrack, addToQueue, moveQueueTrack, toggle, next, previous, seek, close, shuffle, setShuffle, repeat, volume, setVolume, playbackRate, setPlaybackRate]);
 const timeline = useMemo(() => ({ time, duration, buffered }), [time, duration, buffered]);
 return <Context.Provider value={controls}><TimelineContext.Provider value={timeline}>
  {children}
  <audio ref={ref} src={audioSrc} preload="none"
   onPlay={() => { if (wantsPlayback.current) setPlaying(true); }}
   onPlaying={() => { if (wantsPlayback.current) { setPlaying(true); setLoading(false); } }}
   onPause={() => setPlaying(false)}
   onWaiting={() => { if (wantsPlayback.current) setLoading(true); }}
   onSeeking={event => { if (wantsPlayback.current) setLoading(event.currentTarget.readyState < 3); }}
   onSeeked={event => { if (event.currentTarget.readyState >= 3) setLoading(false); updateBuffer(event.currentTarget); }}
   onCanPlay={event => { if (!event.currentTarget.paused) setLoading(false); }}
   onTimeUpdate={event => setTime(event.currentTarget.currentTime)}
   onLoadedMetadata={event => { const value = event.currentTarget.duration; setDuration(Number.isFinite(value) ? value : 0); updateBuffer(event.currentTarget); }}
   onDurationChange={event => { const value = event.currentTarget.duration; setDuration(Number.isFinite(value) ? value : 0); updateBuffer(event.currentTarget); }}
   onProgress={event => updateBuffer(event.currentTarget)}
   onEmptied={() => setBuffered([])}
   onError={() => { if (ref.current?.getAttribute('src') && !useOriginal()) fail(); }}
   onEnded={() => {
    setLoading(false);
    if (liveRef.current) { fail(); return; }
    if (repeat) { if (ref.current) ref.current.currentTime = 0; setTime(0); start(); }
    else advance(true);
   }} />
 </TimelineContext.Provider></Context.Provider>;
}
function clock(value: number) { return Number.isFinite(value) ? `${Math.floor(value / 60)}:${String(Math.floor(value % 60)).padStart(2, '0')}` : '0:00'; }
export function volumeLevel(volume: number): 0 | 1 | 2 | 3 {
 if (volume <= 0) return 0;
 if (volume <= .5) return 1;
 return volume < 1 ? 2 : 3;
}
function VolumeIcon({ volume }: { volume: number }) {
 const level = volumeLevel(volume);
 if (!level) return <VolumeX />;
 return <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
  <path d="M9 5 4 9H1v6h3l5 4Z" />
  <path d="M13 10v4" />
  {level >= 2 && <path d="M17 7v10" />}
  {level >= 3 && <path d="M21 4v16" />}
 </svg>;
}
const EXPAND_EVENT = 'ugatunes:expand-player';
/** Asks the global player to show its full-screen view. */
export function openFullPlayer() { window.dispatchEvent(new Event(EXPAND_EVENT)); }
export function GlobalMusicPlayer() {
 const p = useMusicPlayer();
 const [expanded, setExpanded] = useState(true);
 const [queueOpen, setQueueOpen] = useState(false);
 const [volumeOpen, setVolumeOpen] = useState(false);
 const expandRef = useRef<HTMLButtonElement>(null);
 // Outside Fresh Radio the player carries its own scope so radio styling still applies.
 const onRadio = useLocation({ select: location => location.pathname === '/radio' || location.pathname.startsWith('/radio/') });
 const [scope, setScope] = useState<HTMLDivElement | null>(null);
 const track = p.currentTrack;
 const features = playbackFeatures(track);
 useBlocker({
  shouldBlockFn: ({ action }) => {
   if (action !== 'BACK' || !track || !expanded) return false;
   setExpanded(false); setQueueOpen(false); setVolumeOpen(false);
   return true;
  },
  enableBeforeUnload: false,
  disabled: !track || !expanded,
 });
 useEffect(() => {
  if (!track) { setExpanded(true); setQueueOpen(false); setVolumeOpen(false); }
 }, [track]);
 useEffect(() => {
  const open = () => setExpanded(true);
  window.addEventListener(EXPAND_EVENT, open);
  return () => window.removeEventListener(EXPAND_EVENT, open);
 }, []);
 if (!track) return null;
 if (!onRadio && !scope) return <div ref={setScope} className="music-player-scope" />;
 const minimise = () => { setExpanded(false); setQueueOpen(false); setVolumeOpen(false); };
 const pauseLabel = p.isPlaying || p.isLoading ? 'Pause' : 'Play';
 const playIcon = p.isLoading ? <EqualizerBars /> : p.isPlaying ? <Pause fill="currentColor" /> : <Play fill="currentColor" />;
 const artwork = track.cover ? <img key={track.cover} src={resolveArtwork(track.cover)} alt={`${track.title} ${features.live ? 'logo' : 'cover'}`} className="now-playing-art" onError={event => { const fallback=artworkFallback(track.cover,event.currentTarget.getAttribute('src')??''); if(fallback) event.currentTarget.src=fallback; else event.currentTarget.hidden=true; }} /> : null;
 const content = <>
  {!expanded && <Button ref={expandRef} className="player-floating" aria-label={features.live ? 'Expand radio player' : 'Expand music player'} title={`Open player: ${track.title}`} onClick={() => setExpanded(true)}>
   <EqualizerBars active={p.isPlaying || p.isLoading} />
  </Button>}
  <Dialog open={expanded} onOpenChange={value => { if (!value) minimise(); else setExpanded(true); }}>
   <DialogPortal {...(!onRadio && scope ? { container: scope } : {})}>
    <DialogBackdrop className="now-playing-backdrop" />
    <DialogSurface className={`now-playing-dialog ${features.live ? 'is-live-radio' : ''} ${p.isPlaying ? 'is-playing' : ''}`} onCloseAutoFocus={event => { event.preventDefault(); expandRef.current?.focus(); }}>
     <header className="now-playing-header">
      <Button variant="ghost" className="player-control now-playing-header-control" aria-label="Minimise player" title="Minimise player" onClick={minimise}><ChevronDown /><span>Minimise</span></Button>
      {features.live ? <div className="now-playing-up-next"><span className="now-playing-up-next-label">Fresh Radio</span><span className="radio-air-status" role="status">{p.isPlaying && !p.isLoading && <span className="radio-live-dot" aria-hidden="true" />}{p.error ? 'Offline' : p.isLoading ? 'Connecting' : p.isPlaying ? 'Live' : 'Paused'}</span></div> : <section className="now-playing-up-next" aria-label="Next song" aria-live="polite" aria-atomic="true"><span className="now-playing-up-next-label">Next Song</span>{p.nextTrack ? <><p key={`${p.nextTrack.artistId}-${p.nextTrack.id}`} className="now-playing-up-next-title">{p.nextTrack.title}</p><span className="now-playing-up-next-artist">{p.nextTrack.artist}{p.repeat ? ' · Repeat song' : ''}</span></> : <p className="text-muted-foreground">End of queue</p>}</section>}
      <Button variant="ghost" className="player-control now-playing-header-control" aria-label="Close player" title="Stop and close player" onClick={p.close}><X /><span>Close</span></Button>
     </header>
     <div className="now-playing-body">
      <div className="now-playing-cover">
       {features.live ? <Radio className="now-playing-placeholder" aria-hidden="true" /> : <Music2 className="now-playing-placeholder" aria-hidden="true" />}{artwork}
      </div>
      <div className="now-playing-details">
       <DialogTitle asChild><h1>{features.live ? track.title : <Link to="/radio/song/$artistId/$songId" params={{ artistId: track.artistId, songId: track.id }} onClick={minimise}>{track.title}</Link>}</h1></DialogTitle>
       <DialogDescription asChild><p>{features.live ? track.artist : <Link to="/radio/artist/$artistId" params={{ artistId: track.artistId }} onClick={minimise}>{track.artist}</Link>}</p></DialogDescription>
       {features.live && <p className="radio-station-detail">{track.station?.language} · {track.station?.location}</p>}
       {p.isLoading && <PlayerLoadingStatus />}{p.error && <p role="alert" className="text-xs text-destructive">{p.error}</p>}
      </div>
      {features.seek ? <PlayerSeek /> : <div className="radio-live-wave"><EqualizerBars wide active={p.isPlaying && !p.isLoading} /></div>}
      <div className="now-playing-transport">
       {features.shuffle && <Button variant="ghost" size="icon" className={p.shuffle ? 'text-primary' : 'text-muted-foreground'} title="Shuffle" aria-label="Shuffle" aria-pressed={p.shuffle} onClick={() => p.setShuffle(!p.shuffle)}><Shuffle /></Button>}
       {features.skip && <Button variant="ghost" size="icon" className="now-playing-skip" title="Previous song" aria-label="Previous song" onClick={p.previous}><SkipBack fill="currentColor" /></Button>}
       <Button className="now-playing-play" size="icon" title={pauseLabel} aria-label={pauseLabel} onClick={p.toggle}>{playIcon}</Button>
       {features.skip && <Button variant="ghost" size="icon" className="now-playing-skip" title="Next song" aria-label="Next song" onClick={p.next}><SkipForward fill="currentColor" /></Button>}
       {features.repeat && <Button variant="ghost" size="icon" className={p.repeat ? 'text-primary' : 'text-muted-foreground'} title={p.repeat ? 'Repeat song: on' : 'Repeat song: off'} aria-label="Repeat song" aria-pressed={p.repeat} onClick={() => p.setRepeat(!p.repeat)}>{p.repeat ? <Repeat1 /> : <Repeat />}</Button>}
      </div>
      <footer className="now-playing-tools">
       {features.download && <DownloadButton key={`${track.artistId}-${track.id}`} track={track} player />}
       {features.queue && <Button variant="ghost" className={`player-control ${queueOpen ? 'text-primary' : ''}`} aria-label="Queue" title="Play queue" aria-expanded={queueOpen} onClick={() => setQueueOpen(!queueOpen)}><ListMusic /><span>Queue</span></Button>}
       {features.live && <Button variant="ghost" className="player-control" title="Reconnect to live broadcast" aria-label="Reconnect to live broadcast" onClick={() => p.playTrack(track)}><RefreshCw /><span>Reconnect</span></Button>}
       <Popover open={volumeOpen} onOpenChange={setVolumeOpen}>
        <PopoverTrigger asChild><Button variant="ghost" className="player-control" title={`Adjust volume: ${Math.round(p.volume * 100)}%`} aria-label="Adjust volume"><VolumeIcon volume={p.volume} /><span>Volume</span></Button></PopoverTrigger>
        <PopoverContent side="top" align="center" sideOffset={12} className="music-player-scope z-[2120] w-56" aria-label="Volume controls">
         <div className="mb-3 flex items-center justify-between text-sm"><label htmlFor="player-volume">Volume</label><output htmlFor="player-volume" className="text-muted-foreground">{Math.round(p.volume * 100)}%</output></div>
         <input id="player-volume" aria-label="Volume" aria-valuetext={`${Math.round(p.volume * 100)} percent`} type="range" min="0" max="100" step="1" value={Math.round(p.volume * 100)} onChange={event => p.setVolume(Number(event.target.value) / 100)} className="h-6 w-full" />
        </PopoverContent>
       </Popover>
       {features.speed && <Select value={String(p.playbackRate)} onValueChange={value => p.setPlaybackRate(Number(value))}>
        <SelectTrigger id="player-speed" className="player-control now-playing-speed" aria-label="Playback speed" title="Playback speed"><Gauge /><span>Speed {p.playbackRate}×</span></SelectTrigger>
        <SelectContent side="top" align="end" className="music-player-scope z-[2121]">{[.5, .75, 1, 1.25, 1.5, 2].map(rate => <SelectItem key={rate} value={String(rate)}>{rate === 1 ? '1× (Normal)' : `${rate}×`}</SelectItem>)}</SelectContent>
       </Select>}
       </footer>
      {features.queue && <QueueDialog open={queueOpen} onOpenChange={setQueueOpen} queue={p.queue} currentIndex={p.currentIndex} onPlay={song => p.playTrack(song, p.queue)} onMove={p.moveQueueTrack} />}
      </div>
     </DialogSurface>
   </DialogPortal>
  </Dialog>
 </>;
 // Off Fresh Radio the scope stays mounted so the player follows visitors across every section.
 return onRadio ? content : <div ref={setScope} className="music-player-scope">{content}</div>;
}

function PlayerLoadingStatus() {
 const { time } = useMusicPlayerTimeline();
 return <p role="status" className="text-xs text-highlight">{time > 0 ? 'Buffering…' : 'Loading…'}</p>;
}
function PlayerSeek() {
 const p = useMusicPlayer();
 const { time, duration, buffered } = useMusicPlayerTimeline();
 const progress = `${duration > 0 ? Math.min(Math.max(time / duration, 0), 1) * 100 : 0}%`;
 return (
      <div className="now-playing-seek">
       <div className="now-playing-timeline">
        <div className="now-playing-bars" aria-hidden="true" style={{ clipPath: `inset(0 calc(100% - ${progress}) 0 0)` }}>
         <EqualizerBars active={p.isPlaying && !p.isLoading} wide />
        </div>
        <div className="now-playing-timeline-rail" aria-hidden="true">
         {duration > 0 && buffered.map(range => <span key={range.start} className="now-playing-buffer" style={{ left: `${range.start / duration * 100}%`, width: `${(range.end - range.start) / duration * 100}%` }} />)}
         <span className="now-playing-progress" style={{ width: progress }} />
        </div>
        <input aria-label="Seek" type="range" min="0" max={duration} value={Math.min(time, duration) || 0} step=".1" disabled={!duration} onChange={event => p.seek(Number(event.target.value))} />
       </div>
       <div className="flex justify-between text-xs text-muted-foreground"><span>{clock(time)}</span><span>{clock(duration)}</span></div>
      </div>
 );
}
