import { PlayerPictureInPicture, VideoPresentationBridge } from './PlayerPictureInPicture';
import { memo, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { isHLSProvider, isVideoProvider, MediaPlayer, MediaProvider, type MediaPlayerInstance, type PlayerSrc } from "@vidstack/react";
import { DefaultVideoLayout, defaultLayoutIcons } from "@vidstack/react/player/layouts/default";
import { VideoLoader } from "./VideoLoader";
import { PersistentVideoSlot } from "./PersistentVideoSlot";
import { PlayerGestures } from "./PlayerGestures";
import { MovieSeekButton } from "./MovieSeekButton";
import { MiniVideoControls } from "./MiniVideoControls";
import { VideoMediaSession, VideoPauseListener, useVideoAutoPlay } from "./VideoMediaSession";
import { MoviePlaybackMenus, moviePlaybackRates } from "./MoviePlaybackMenus";
import { movieSource, youtubeMovieUrl } from "@/lib/freshflix/playback-source";

// Vidstack's layout uses reactive refs; do not recreate its menu tree on loading updates.
const MovieControls = memo(function MovieControls() {
  return <DefaultVideoLayout noGestures colorScheme="dark" icons={defaultLayoutIcons}
    playbackRates={moviePlaybackRates} seekStep={10} menuGroup="top"
    smallLayoutWhen={({ width, height }) => width < 768 || height < 380}
    slots={{ topControlsGroupEnd: <MoviePlaybackMenus />, pipButton: <PlayerPictureInPicture />,
      smallLayout: { topControlsGroupEnd: <><MoviePlaybackMenus /><PlayerPictureInPicture /></> }, downloadButton: null, bufferingIndicator: null,
      beforePlayButton: <MovieSeekButton seconds={-10} />,
      afterPlayButton: <MovieSeekButton seconds={10} /> }} />;
});

export type MoviePlayerProps = {
  src: string;
  title: string;
  youtube?: boolean;
  onError: () => void;
  onSlowLoadingChange?: (slow: boolean) => void;
  /** Floating mini player: resumes at startTime and never docks itself. */
  mini?: boolean;
  startTime?: number;
  onTime?: (time: number) => void;
  overlay?: ReactNode;
};

/** API titles play in Reelplexi's own hosted player, which brings its own controls. */
function HostedPlayer({ src, title, onSlowLoadingChange }: MoviePlayerProps) {
  useEffect(() => { document.dispatchEvent(new Event("fresh:hosted-play")); }, [src]);
  return <iframe src={src} title={title} allow="autoplay; fullscreen; encrypted-media; picture-in-picture" allowFullScreen
    referrerPolicy="strict-origin-when-cross-origin" onLoad={() => onSlowLoadingChange?.(false)} className="absolute inset-0 h-full w-full border-0 bg-black" />;
}

export default function MoviePlayer(props: MoviePlayerProps) {
  if (props.src.startsWith("/api/public/studio/player/")) return <HostedPlayer {...props} />;
  return <PersistentVideoSlot selection={{ ...props, kind: "movie", youtube: props.youtube ?? Boolean(youtubeMovieUrl(props.src)) }} />;
}

export function MoviePlayback({ src, title, youtube = false, onError, onSlowLoadingChange, mini = false, startTime, onTime, overlay }: MoviePlayerProps) {
  const autoPlay = useVideoAutoPlay(src);
  // The Studio counts YouTube movies; trailers use the same player and are not movie plays.
  const countYouTube = Boolean(youtubeMovieUrl(src)) && !title.endsWith(" trailer");
  const source = useMemo<PlayerSrc>(() => movieSource(src, youtube), [src, youtube]);
  const time = useRef(0);
  const resumeAt = useRef(startTime);
  const player = useRef<MediaPlayerInstance>(null);
  const [started, setStarted] = useState(false);
  const [loading, setLoading] = useState(true);
  const readinessTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const failed = useRef(false);
  const errorCallback = useRef(onError);
  const slowLoadingCallback = useRef(onSlowLoadingChange);
  useEffect(() => { errorCallback.current = onError; }, [onError]);
  useEffect(() => { slowLoadingCallback.current = onSlowLoadingChange; }, [onSlowLoadingChange]);
  const clearReadinessTimer = () => {
    if (readinessTimer.current !== null) clearTimeout(readinessTimer.current);
    readinessTimer.current = null;
  };
  const handleError = () => {
    clearReadinessTimer();
    slowLoadingCallback.current?.(false);
    setStarted(true);
    setLoading(false);
    if (failed.current) return;
    failed.current = true;
    if (countYouTube) document.dispatchEvent(new Event("fresh:hosted-fail"));
    errorCallback.current();
  };
  useEffect(() => {
    failed.current = false;
    setStarted(false);
    setLoading(true);
  }, [src, youtube]);
  useEffect(() => {
    if (loading && !failed.current) {
      readinessTimer.current = setTimeout(() => slowLoadingCallback.current?.(true), 20000);
    }
    return () => {
      clearReadinessTimer();
      slowLoadingCallback.current?.(false);
    };
  }, [src, youtube, loading]);
  return (
    <MediaPlayer
      ref={player}
      onTimeUpdate={(detail) => { time.current = detail.currentTime; onTime?.(detail.currentTime); }}
      onPause={() => setLoading(false)}
      onCanPlay={() => {
        const at = resumeAt.current;
        resumeAt.current = undefined;
        if (at && player.current) player.current.currentTime = at;
        clearReadinessTimer();
        setLoading(false);
      }}
      className={`freshflix-player relative h-full w-full ${!started ? "player-awaiting-frame" : ""}`}
      title={title}
      src={source}
      viewType="video"
      streamType="on-demand"
      autoPlay={autoPlay}
      playsInline
      controls={false}
      load="eager"
      preload="metadata"
      posterLoad="custom"
      onPlaying={() => { if (countYouTube) document.dispatchEvent(new Event("fresh:hosted-play")); clearReadinessTimer(); setStarted(true); setLoading(false); }}
      onWaiting={() => setLoading(true)}
      onAutoPlayFail={() => {
        const instance = player.current;
        if (!autoPlay || !instance || instance.muted) { setLoading(false); return; }
        instance.muted = true;
        void instance.play().catch(() => setLoading(false));
      }}
      onEnded={() => setLoading(false)}
      onContextMenu={(event) => event.preventDefault()}
      onError={handleError}
      onProviderChange={(provider) => {
        if (isHLSProvider(provider)) provider.library = () => import('hls.js');
        if (isVideoProvider(provider)) {
          provider.video.controls = false;
          provider.video.removeAttribute("controls");
          provider.video.playsInline = true;
          provider.video.setAttribute("webkit-playsinline", "");
          provider.video.setAttribute("controlsList", "nodownload");
          provider.video.setAttribute("autopictureinpicture", "");
        }
      }}
    >
      <MediaProvider />
      <VideoPresentationBridge />
      <VideoPauseListener />
      <VideoMediaSession title={title} />
      <PlayerGestures seek />
      <VideoLoader loading={loading} />
      {mini ? <MiniVideoControls /> : <MovieControls />}
      {overlay}
    </MediaPlayer>
  );
}