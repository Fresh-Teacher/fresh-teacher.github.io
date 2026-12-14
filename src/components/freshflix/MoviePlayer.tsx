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

export default function MoviePlayer(props: MoviePlayerProps) {
  return <PersistentVideoSlot selection={{ ...props, kind: "movie", youtube: props.youtube ?? false }} />;
}

export function MoviePlayback({ src, title, youtube = false, onError, onSlowLoadingChange, mini = false, startTime, onTime, overlay }: MoviePlayerProps) {
  const autoPlay = useVideoAutoPlay(src);
  const source = useMemo<PlayerSrc>(() => youtube ? src : { src, type: /\.m3u8(?:[?#]|$)/i.test(src) ? "application/x-mpegurl" : "video/mp4" }, [src, youtube]);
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
      onPlaying={() => { clearReadinessTimer(); setStarted(true); setLoading(false); }}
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