import { Component, lazy, Suspense, useState, type ReactNode } from "react";
import { AlertTriangle, Download, Play, RotateCcw, SkipForward } from "lucide-react";
import { Button } from "@/components/freshflix/ui/button";
import { LandscapeRow } from "./LandscapeCard";
import { VideoLoader } from "./VideoLoader";
import { preloadMoviePlayer } from "./DetailPage";
import { episodeUrl, totalEpisodes } from "@/lib/freshflix/series-episodes";
import type { MediaDetail } from "@/lib/freshflix/tmdb.functions";
import { closePageDock } from "@/lib/freshflix/video-dock";

const MoviePlayer = lazy(preloadMoviePlayer);
const warm = () => { void preloadMoviePlayer().catch(() => {}); };

class Boundary extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  override componentDidCatch() { this.props.onError(); }
  override render() { return this.state.failed ? null : this.props.children; }
}

export function SeriesPage({ series }: { series: NonNullable<MediaDetail["series"]> }) {
  const { show, more, others } = series;
  const [seasonIndex, setSeasonIndex] = useState(0);
  const [playing, setPlaying] = useState<{ season: number; episode: number } | null>(null);
  const [failed, setFailed] = useState(false);
  const fail = () => { closePageDock(window.location.pathname); setFailed(true); };
  const [unavailable, setUnavailable] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const season = show.seasons[seasonIndex] ?? show.seasons[0];
  const play = (s: number, episode: number) => {
    if (!episodeUrl(show, s, episode)) {
      setPlaying(null);
      setUnavailable(true);
      return;
    }
    setUnavailable(false);
    setFailed(false);
    setAttempt((n) => n + 1);
    setPlaying({ season: s, episode });
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const current = playing ? show.seasons[playing.season] : null;
  const next = playing && current
    ? playing.episode < current.episodes
      ? { season: playing.season, episode: playing.episode + 1 }
      : playing.season + 1 < show.seasons.length ? { season: playing.season + 1, episode: 1 } : null
    : null;
  const src = playing ? episodeUrl(show, playing.season, playing.episode) : null;
  const label = playing && current ? `Season ${current.season} · Episode ${playing.episode}` : null;

  return (
    <div className="pb-20 pt-16">
      <div className="mx-auto max-w-6xl sm:px-10 sm:pt-6">
        <div className="relative aspect-video w-full overflow-hidden bg-muted sm:rounded-lg">
          {show.thumbnail && <><img src={show.thumbnail} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover" /><div className="absolute inset-0 bg-gradient-to-t from-background via-background/80 to-background/40" /></>}
          {show.thumbnail && <img src={show.thumbnail} alt={show.title} fetchPriority="high" decoding="async" className="absolute inset-0 h-full w-full object-contain" />}
          {src && !failed ? (
            <Boundary key={attempt} onError={fail}>
              <Suspense fallback={<VideoLoader />}>
                <MoviePlayer key={src} src={src} title={`${show.title} — ${label}`} onError={fail} />
              </Suspense>
            </Boundary>
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-end gap-3 bg-gradient-to-t from-background/90 via-background/25 to-transparent p-4 text-center">
              {show.vj && <span className="rounded-full bg-background/85 px-3 py-1 text-xs font-medium text-foreground">Luganda • {show.vj}</span>}
              {unavailable || (!playing && !episodeUrl(show, 0, 1)) ? (
                <p role="status" className="flex items-center gap-2 text-sm text-foreground"><AlertTriangle className="h-4 w-4 shrink-0 text-primary" />This episode is not available yet.</p>
              ) : failed ? (
                <div role="alert" className="flex flex-col items-center gap-2 text-sm text-foreground">
                  <p className="flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-primary" />This episode could not be played.</p>
                  {playing && <Button className="min-h-11" onClick={() => play(playing.season, playing.episode)}><RotateCcw />Retry</Button>}
                </div>
              ) : (
                <Button className="min-h-11" onFocus={warm} onPointerDown={warm} onClick={() => play(0, 1)}>
                  <Play className="fill-current" />Play Episode 1
                </Button>
              )}
            </div>
          )}
        </div>
        {playing && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-4 sm:px-0">
            <p className="text-sm font-medium text-foreground">{label}</p>
            {next && <Button variant="secondary" size="sm" className="min-h-11" onClick={() => play(next.season, next.episode)}><SkipForward />Next episode</Button>}
          </div>
        )}
      </div>
      <section className="mx-auto max-w-6xl px-4 pt-6 sm:px-10">
        <p className="text-xs font-semibold uppercase text-primary">Series</p>
        <h1 className="mt-2 break-words font-display text-3xl leading-tight text-foreground sm:text-5xl">{show.title}</h1>
        {show.vj && <p className="mt-3 text-sm text-muted-foreground">Luganda translation by <span className="text-foreground">{show.vj}</span></p>}
        <p className="mt-2 text-sm text-muted-foreground">{show.seasons.length} {show.seasons.length === 1 ? "season" : "seasons"} · {totalEpisodes(show)} episodes</p>

        {show.seasons.length > 1 && <div role="tablist" aria-label="Seasons" className="no-scrollbar mt-6 flex gap-2 overflow-x-auto pb-1">
          {show.seasons.map((s, i) => (
            <Button key={s.season} role="tab" aria-selected={i === seasonIndex} variant={i === seasonIndex ? "default" : "secondary"} size="sm" className="min-h-11 shrink-0" onClick={() => setSeasonIndex(i)}>
              {s.label ?? `Season ${s.season}`}
            </Button>
          ))}
        </div>}
        {season && (
          <ul aria-label={`Season ${season.season} episodes`} className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: season.episodes }, (_, k) => k + 1).map((ep) => {
              const active = playing?.season === seasonIndex && playing.episode === ep;
              const url = episodeUrl(show, seasonIndex, ep);
              return (
                <li key={ep} className={`grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2 rounded-md border p-2 pl-3 ${active ? "border-primary bg-secondary" : "border-border"}`}>
                  <span className="min-w-0 truncate text-sm text-foreground">Episode {ep}</span>
                  <Button size="sm" className="min-h-11" disabled={!url} onPointerDown={url ? warm : undefined} onClick={() => play(seasonIndex, ep)} aria-label={`Watch season ${season.season} episode ${ep}`}>
                    <Play className="fill-current" />Watch
                  </Button>
                  {url ? <Button asChild size="sm" variant="secondary" className="min-h-11">
                    <a href={season.downloads?.[ep - 1] || url} rel="noopener noreferrer" aria-label={`Download season ${season.season} episode ${ep}`}><Download /></a>
                  </Button> : <span className="text-xs text-muted-foreground">Unavailable</span>}
                </li>
              );
            })}
          </ul>
        )}
      </section>
      {more.length > 0 && <LandscapeRow title={`More by ${show.vj}`} items={more} />}
      <LandscapeRow title="Luganda Series" items={others} />
    </div>
  );
}
