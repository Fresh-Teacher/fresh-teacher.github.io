import { useImageSources } from "@/hooks/use-image-sources";
import { withCloudflareImages } from "@/lib/cloudflare-media";
import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { AlertTriangle, Download, ExternalLink, Film, Mail, MessageCircle, Phone, Play, RotateCcw, Star, X } from "lucide-react";
import type { MediaDetail } from "@/lib/freshflix/tmdb.functions";
import { Button } from "@/components/freshflix/ui/button";
import { LandscapeCard, LandscapeRow } from "./LandscapeCard";
import { detailRows, type MediaRow, mediaKey } from "@/lib/freshflix/media-browsing";
import { mediaRequestUrl, movieRequestLinks, trailerSearchUrl } from "@/lib/freshflix/config";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useMovieImage } from "@/hooks/freshflix/use-movie-image";
import { selectedStreamIndex, translatorNames, vjSlug } from "@/lib/freshflix/seo";
import { AdSenseBanner } from "./AdSenseBanner";
import { VideoLoader } from "./VideoLoader";
import { closePageDock, useDockItem } from "@/lib/freshflix/video-dock";
import { movieFileExtension, youtubeMovieUrl } from "@/lib/freshflix/playback-source";
import { Link } from '@tanstack/react-router';
import { ReelplexiPlayer } from './ReelplexiPlayer';

// Keep the player lazy; available movies begin loading after hydration.
let playerChunk: Promise<typeof import("./MoviePlayer")> | null = null;
export const preloadMoviePlayer = () => (playerChunk ??= import("./MoviePlayer").catch((error: unknown) => {
  playerChunk = null;
  throw error;
}));
const warmMoviePlayer = () => { void preloadMoviePlayer().catch(() => {}); };
let MoviePlayer = lazy(preloadMoviePlayer);
const playerFallback = <VideoLoader />;

// Playback mounts after hydration or interaction, keeping browser media out of SSR.
/** Actor photo from saved storage first, then the original, then initials. */
function CastPhoto({ name, photo }: { name: string; photo: string | null }) {
  const { src, onError, imgRef } = useImageSources(photo ? withCloudflareImages([photo], "cast") : []);
  if (!src) return <span className="flex h-full items-center justify-center font-display text-2xl text-muted-foreground" aria-hidden="true">{name.split(/\s+/).map((part) => part[0]).slice(0, 2).join("")}</span>;
  return <img key={src} ref={imgRef} src={src} alt={name} loading="lazy" decoding="async" className="h-full w-full object-cover" onError={onError} />;
}

class PlayerBoundary extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  override componentDidCatch() { this.props.onError(); }
  override render() { return this.state.failed ? null : this.props.children; }
}

type VjSelection = { selectedVj?: string; onVjChange?: (vj: string) => void };
export function DetailPage({ d, rows, selectedVj, onVjChange }: { d: MediaDetail; rows: MediaRow[] } & VjSelection) {
  const translatedStreams = d.kind === "movie" && d.streamsTranslated !== false ? (d.streams ?? []) : [];
  const vjs = translatorNames(translatedStreams);
  const ownVj = translatedStreams[0]?.vj ?? null;
  const recommendations = detailRows(d, rows, ownVj && ownVj !== "Luganda Translated" ? ownVj : ownVj ? "Luganda Translated" : null);
  const [similar, ...others] = recommendations;
  return (
    <div className="pb-20 pt-16">
      <div className="mx-auto max-w-6xl sm:px-10 sm:pt-6">
        {d.reelplexi ? <>
          <ReelplexiPlayer id={d.id} title={d.title} />
          {d.reelplexi.versions.length > 1 && <div className="mt-3 flex flex-wrap items-center gap-2 px-4 sm:px-0">
            <span className="text-sm font-medium text-muted-foreground">Watch by VJ:</span>
            {d.reelplexi.versions.map(version => <Button asChild key={version.id} size="sm" className="min-h-11" variant={version.id === d.id ? 'default' : 'secondary'}>
              <Link to="/freshflix/movie/$id" params={{ id: String(version.id) }} aria-current={version.id === d.id ? 'page' : undefined}>{version.vj || 'Original audio'}</Link>
            </Button>)}
          </div>}
        </> : <Player key={`${d.kind}-${d.id}`} d={d} {...(selectedVj ? { selectedVj } : {})} {...(onVjChange ? { onVjChange } : {})} />}
      </div>
      <section className="mx-auto max-w-6xl px-4 pt-6 sm:px-10">
        <p className="text-xs font-semibold uppercase text-primary">
          {d.kind === "tv" ? "Series" : "Film"}
        </p>
        <h1 className="mt-2 break-words font-display text-3xl leading-tight text-foreground sm:text-5xl">
          {d.title}
        </h1>
        {vjs.length > 0 && <p className="mt-3 text-sm text-muted-foreground">Luganda translations by <span className="text-foreground">{vjs.join(" & ")}</span></p>}
        <div className="mt-5 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
          <span className="flex items-center gap-1 text-foreground">
            <Star className="h-4 w-4 fill-primary text-primary" />
            {d.rating} / 10
          </span>
          {Boolean(d.voteCount) && <span>{d.voteCount?.toLocaleString()} votes</span>}
          {d.year && <span>{d.year}</span>}
          {d.runtime && <span>{d.runtime}</span>}
        </div>
        {d.tagline && <p className="mt-4 italic text-muted-foreground">{d.tagline}</p>}
        <p className="mt-4 max-w-3xl leading-relaxed text-foreground/85">{d.overview}</p>
        {d.director && <p className="mt-4 text-sm text-muted-foreground">Director: <span className="text-foreground/85">{d.director}</span></p>}
        {d.genres.length > 0 && (
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            Genres: <span className="text-foreground/85">{d.genres.join(", ")}</span>
          </p>
        )}
      </section>
      <div className="mx-auto max-w-6xl px-4 sm:px-10"><AdSenseBanner key={`${d.kind}-${d.id}`} unit="content" /></div>
      {d.cast.length > 0 && (
        <section className="mx-auto mt-10 max-w-6xl px-4 sm:px-10">
          <h2 className="mb-4 font-display text-xl text-foreground">Cast</h2>
          <div className="no-scrollbar flex gap-4 overflow-x-auto pb-2">
            {d.cast.map((c) => (
              <div key={c.name + c.character} className="w-24 shrink-0 text-center">
                <div className="mx-auto h-24 w-24 overflow-hidden rounded-full bg-muted">
                  <CastPhoto name={c.name} photo={c.photo} />
                </div>
                <p className="mt-2 truncate text-xs font-semibold text-foreground">{c.name}</p>
                <p className="truncate text-[11px] text-muted-foreground">{c.character}</p>
              </div>
            ))}
          </div>
        </section>
      )}
      {similar && (
        <section className="mx-auto mt-10 max-w-6xl px-4 sm:px-10">
          <h2 className="mb-4 font-display text-xl text-foreground">{similar.title}</h2>
          <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3">
            {similar.items.map((m) => (
              <LandscapeCard key={mediaKey(m)} m={m} grid />
            ))}
          </div>
        </section>
      )}
      {others.map((r) => (
          <LandscapeRow key={r.title} title={r.title} items={r.items} />
        ))}
    </div>
  );
}

function Player({ d, selectedVj, onVjChange }: { d: MediaDetail } & VjSelection) {
  const dock = useDockItem();
  // Streams arrive with the detail from the server, translated releases first.
  const streams = d.kind === "movie" ? (d.streams ?? []) : [];
  const selectedIndex = selectedStreamIndex(streams, selectedVj);
  const [mode, setMode] = useState<"idle" | "trailer" | "movie">("idle");
  useEffect(() => {
    if (streams.length > 0) setMode("movie");
  }, [d.id]);
  useEffect(() => {
    if (dock?.kind !== "movie" || dock.path !== window.location.pathname) return;
    if (streams.some(stream => stream.href === dock.src)) setMode("movie");
    else if (dock.youtube) setMode("trailer");
  }, [dock?.session]);
  const [streamIndex, setStreamIndex] = useState(selectedIndex >= 0 ? selectedIndex : 0);
  const [failed, setFailed] = useState(false);
  const [slowLoading, setSlowLoading] = useState(false);
  const startupTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const updateSlowLoading = (slow: boolean) => {
    if (!slow && startupTimer.current !== null) {
      clearTimeout(startupTimer.current);
      startupTimer.current = null;
    }
    setSlowLoading(slow);
  };
  const [attempt, setAttempt] = useState(0);
  // Notices sit above the page's player; a stopped or failed player must not float on its own page.
  const fail = () => { closePageDock(window.location.pathname); setFailed(true); };
  const cancel = () => { closePageDock(window.location.pathname); setMode("idle"); setFailed(false); setSlowLoading(false); };
  const selectMode = (next: "movie" | "trailer") => {
    if (failed && playerChunk === null) MoviePlayer = lazy(preloadMoviePlayer);
    setFailed(false);
    setSlowLoading(false);
    setAttempt((value) => value + 1);
    setMode(next);
  };
  const { src: img, loaded, imgRef, onLoad, onError } = useMovieImage(d, true);
  useEffect(() => {
    if (selectedIndex < 0) return;
    setStreamIndex(selectedIndex);
    setFailed(false);
    setSlowLoading(false);
  }, [selectedIndex]);
  const activeStream = streams[streamIndex] ?? streams[0] ?? null;
  const movieYouTube = activeStream ? youtubeMovieUrl(activeStream.href) : null;
  const fileExtension = movieFileExtension(activeStream?.href ?? "");
  const showMovie = mode === "movie" && Boolean(activeStream) && !failed;
  const showTrailer = mode === "trailer" && Boolean(d.trailerKey) && !failed;
  // Recovery remains available even if the player chunk itself stalls.
  useEffect(() => {
    if (!showMovie && !showTrailer) return;
    startupTimer.current = setTimeout(() => setSlowLoading(true), 20000);
    return () => {
      if (startupTimer.current !== null) clearTimeout(startupTimer.current);
      startupTimer.current = null;
    };
  }, [attempt, showMovie, showTrailer]);
  const request = movieRequestLinks(d.title, d.year);
  return (
    <div>
      <div
        className={`relative aspect-video w-full overflow-hidden bg-muted sm:rounded-lg ${img && !loaded && !showMovie && !showTrailer ? "img-shimmer" : ""}`}
      >
        {img && img !== d.backdrop && (
          <><img src={img} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover" /><div className="absolute inset-0 bg-gradient-to-t from-background via-background/80 to-background/40" /></>
        )}
        {img && (
          <img
            key={img}
            ref={imgRef}
            src={img}
            alt={d.title}
            decoding="async"
            onLoad={onLoad}
            onError={onError}
            className={`absolute inset-0 h-full w-full ${img === d.backdrop ? "object-cover" : "object-contain"} transition-opacity duration-500 ${loaded ? "opacity-100" : "opacity-0"}`}
          />
        )}
        {showMovie && activeStream ? (
          <PlayerBoundary key={attempt} onError={fail}>
            <Suspense fallback={playerFallback}>
              <MoviePlayer key={activeStream.href} src={activeStream.href} title={activeStream.vj ? `${d.title} (${activeStream.vj})` : d.title} youtube={Boolean(movieYouTube)} onError={fail} onSlowLoadingChange={updateSlowLoading} />
            </Suspense>
          </PlayerBoundary>
        ) : showTrailer ? (
          <PlayerBoundary key={attempt} onError={fail}>
            <Suspense fallback={playerFallback}>
              <MoviePlayer key={`trailer-${d.trailerKey}`} src={`https://www.youtube.com/watch?v=${d.trailerKey}`} title={`${d.title} trailer`} youtube onError={fail} onSlowLoadingChange={updateSlowLoading} />
            </Suspense>
          </PlayerBoundary>
        ) : mode === "idle" ? (
          <>
            <div className="absolute inset-0 flex flex-col items-center justify-end gap-3 bg-gradient-to-t from-background/90 via-background/25 to-transparent p-4 text-center">
              {activeStream && activeStream.vj && (
                <span className="rounded-full bg-background/85 px-3 py-1 text-xs font-medium text-foreground">
                  Luganda • {activeStream.vj}
                </span>
              )}
              <div className="flex flex-wrap justify-center gap-3">
                <Button className="min-h-11" onFocus={warmMoviePlayer} onPointerDown={warmMoviePlayer} onClick={() => selectMode("movie")}>
                  <Play className="fill-current" />
                  Play Movie
                </Button>
                {Boolean(d.trailerKey) && (
                <Button className="min-h-11" variant="secondary" onFocus={warmMoviePlayer} onPointerDown={warmMoviePlayer} onClick={() => selectMode("trailer")}>
                  <Film />
                  Watch Trailer
                </Button>
                )}
              </div>
            </div>
          </>
        ) : null}
      {(showMovie || showTrailer) && slowLoading && (
        <div className="absolute inset-0 z-[36] flex flex-col items-center justify-center gap-2 overflow-y-auto bg-background/85 p-3 text-center text-sm text-foreground sm:p-6">
          <p role="status">Connection seems slow</p>
          <div className="flex flex-wrap items-center justify-center gap-2">
          <Button variant="secondary" size="sm" className="min-h-11" onClick={() => selectMode(showMovie ? "movie" : "trailer")}>
            <RotateCcw />Retry Playback
          </Button>
          <Button variant="secondary" size="sm" className="min-h-11" onClick={cancel}>
            <X />Cancel
          </Button>
          {showMovie && movieYouTube && <Button asChild variant="link" className="min-h-11 whitespace-normal">
            <a href={movieYouTube} target="_blank" rel="noopener noreferrer"><ExternalLink />Open movie on YouTube</a>
          </Button>}
          {showTrailer && d.trailerKey && (
          <Button asChild variant="link" className="min-h-11 whitespace-normal">
            <a href={`https://www.youtube.com/watch?v=${encodeURIComponent(d.trailerKey)}`} target="_blank" rel="noopener noreferrer">
              <ExternalLink />
              Open directly on YouTube
            </a>
          </Button>
          )}
          </div>
        </div>
      )}
      {mode !== "idle" && !showMovie && !showTrailer && (
        <div role="alert" className="absolute inset-0 z-[36] flex flex-col items-center justify-center gap-2 overflow-y-auto bg-background/85 p-3 text-center text-sm text-foreground sm:p-6">
          <p className="flex max-w-lg items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-primary" />
            {failed ? mode === "trailer" ? "Trailer playback failed. You can try watching on YouTube." : movieYouTube ? "YouTube could not play this movie here. Try opening it on YouTube." : fileExtension === "mkv" || fileExtension === "mov" ? "Your browser may not support this file's video or audio format. Try another version, or download it and open it in VLC." : "Playback failed. Please try again." : mode === "movie" ? "This movie is not yet available on FreshFlix." : "This trailer is not yet available on FreshFlix."}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button size="sm" variant="secondary" className="min-h-11" onClick={cancel}>
              <X />Cancel
            </Button>
            {failed && mode === "movie" && movieYouTube && <Button asChild size="sm" className="min-h-11 whitespace-normal">
              <a href={movieYouTube} target="_blank" rel="noopener noreferrer"><ExternalLink />Open movie on YouTube</a>
            </Button>}
            {failed && mode === "trailer" && d.trailerKey && (
              <Button asChild size="sm" className="min-h-11 whitespace-normal">
                <a href={`https://www.youtube.com/watch?v=${encodeURIComponent(d.trailerKey)}`} target="_blank" rel="noopener noreferrer">
                  <ExternalLink />
                  Watch Trailer on YouTube
                </a>
              </Button>
            )}
            {failed && (
              <Button size="sm" variant="secondary" className="min-h-11" onClick={() => selectMode(mode === "trailer" ? "trailer" : "movie")}>
                <RotateCcw />
                Retry Playback
              </Button>
            )}
            {mode === "movie" ? (
              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="link" className="min-h-11 whitespace-normal">Request Movie</Button>
                </DialogTrigger>
                <DialogContent className="max-h-[85dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-lg">
                  <DialogHeader>
                    <DialogTitle className="pr-6 tracking-normal">Request Movie</DialogTitle>
                    <DialogDescription className="break-words">{d.title}{d.year ? ` (${d.year})` : ""}</DialogDescription>
                  </DialogHeader>
                  <p className="break-words text-sm text-foreground">{request.message}</p>
                  <div className="grid gap-3">
                    <Button asChild variant="secondary" className="h-auto min-h-11 justify-start whitespace-normal py-3">
                      <a href={request.email}><Mail /><span className="min-w-0 text-left">Email<span className="block break-all text-xs text-muted-foreground">freshteacheruganda256@gmail.com</span></span></a>
                    </Button>
                    <Button asChild variant="secondary" className="h-auto min-h-11 justify-start whitespace-normal py-3">
                      <a href={request.whatsapp} target="_blank" rel="noopener noreferrer"><MessageCircle /><span className="text-left">WhatsApp<span className="block text-xs text-muted-foreground">+256786812837</span></span></a>
                    </Button>
                    <Button asChild variant="secondary" className="h-auto min-h-11 justify-start whitespace-normal py-3">
                      <a href={request.phone}><Phone /><span className="text-left">Phone call<span className="block text-xs text-muted-foreground">+256750687790</span></span></a>
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            ) : !d.trailerKey ? (
              <Button asChild variant="link" className="min-h-11 whitespace-normal">
                <a href={trailerSearchUrl(d.title, d.year)} target="_blank" rel="noopener noreferrer">
                  <ExternalLink />Search for trailer on YouTube
                </a>
              </Button>
            ) : (
              <Button asChild variant="link" className="min-h-11 whitespace-normal">
                <a href={mediaRequestUrl("trailer", d.title)} target="_blank" rel="noopener noreferrer">Request Trailer</a>
              </Button>
            )}
          </div>
        </div>
      )}
      </div>
      {(d.kind === "movie" || showMovie || showTrailer) && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-4 sm:px-0">
          <div className="flex flex-wrap items-center gap-2">
            {streams.length > 1 && (
              <span className="text-sm font-medium text-muted-foreground">{d.streamsTranslated === false ? "Choose version:" : "Watch by VJ:"}</span>
            )}
            {streams.length > 1 &&
              streams.map((s, idx) => (
                <Button
                  key={s.href}
                  size="sm"
                  className="min-h-11"
                  variant={idx === streamIndex ? "default" : "secondary"}
                  aria-pressed={idx === streamIndex}
                  onClick={() => {
                    setStreamIndex(idx);
                    selectMode("movie");
                    onVjChange?.(vjSlug(s.vj));
                  }}
                >
                  {s.vj || "Original audio"}{streams.some((other, otherIndex) => otherIndex !== idx && other.vj === s.vj) ? ` · Version ${streams.slice(0, idx + 1).filter(other => other.vj === s.vj).length}` : ""}
                </Button>
              ))}
            {streams.length === 1 && activeStream && mode !== "idle" && (
              <span className="text-xs font-medium text-muted-foreground">
                {activeStream.vj ? `Luganda • ${activeStream.vj}` : "Original audio"}
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {d.kind === "movie" && (activeStream ? movieYouTube ? (
              <Button asChild size="sm" className="min-h-11">
                <a href={movieYouTube} target="_blank" rel="noopener noreferrer"><ExternalLink />Watch on YouTube</a>
              </Button>
            ) : (
              <Button asChild size="sm" className="movie-download-button min-h-11">
                <a href={activeStream.download ?? activeStream.href} download={`${d.title}${activeStream.vj ? ` (${activeStream.vj})` : ""}.${fileExtension}`} rel="noreferrer">
                  <Download />Download Movie
                </a>
              </Button>
            ) : (
              <Button disabled size="sm" className="movie-download-button min-h-11"><Download />Download unavailable</Button>
            ))}
            {showTrailer && (
              <Button size="sm" className="min-h-11" onClick={() => selectMode("movie")}>
                <Play className="fill-current" />
                Play Movie
              </Button>
            )}
            {showMovie && d.trailerKey && (
              <Button size="sm" className="min-h-11" variant="secondary" onClick={() => selectMode("trailer")}>
                <Film />
                Watch Trailer
              </Button>
            )}
          </div>
        </div>
      )}
      {d.kind === "movie" && <p className="mt-2 px-4 text-xs text-muted-foreground sm:px-0">
        {movieYouTube ? 'YouTube movies play here or on YouTube; direct file downloads are not available.' : activeStream ? fileExtension === 'mkv' || fileExtension === 'mov' ? 'Downloads the selected version. If your browser cannot play this format, open the downloaded file in VLC.' : 'Downloads the selected version.' : 'A download will be available when a full movie source is added.'}
      </p>}
    </div>
  );
}
