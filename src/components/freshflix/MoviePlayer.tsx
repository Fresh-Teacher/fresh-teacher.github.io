import { useEffect, useRef, useState, type ReactNode } from "react";
import { isVideoProvider, MediaPlayer, MediaProvider, type MediaPlayerInstance } from "@vidstack/react";
import { DefaultVideoLayout, defaultLayoutIcons } from "@vidstack/react/player/layouts/default";
import { VideoLoader } from "./VideoLoader";
import { dockOnLeave, rememberHref, takeDockTime } from "@/lib/freshflix/video-dock";
import { PlayerGestures } from "./PlayerGestures";
import { MovieSeekButton } from "./MovieSeekButton";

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

export default function MoviePlayer({ src, title, youtube = false, onError, onSlowLoadingChange, mini = false, startTime, onTime, overlay }: MoviePlayerProps) {
  const time = useRef(0);
  const playing = useRef(false);
  const resumeAt = useRef<number | undefined>(undefined);
  const player = useRef<MediaPlayerInstance>(null);
  useEffect(() => {
    resumeAt.current = mini ? startTime : takeDockTime(src);
    if (mini) return;
    const path = rememberHref();
    return () => dockOnLeave(path, playing.current, (href, p) => ({ kind: "movie", src, title, youtube, time: time.current, href, path: p }));
  }, [src]);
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
      onPlay={() => { playing.current = true; }}
      onPause={() => { playing.current = false; setLoading(false); }}
      onCanPlay={() => {
        const at = resumeAt.current;
        resumeAt.current = undefined;
        if (at && player.current) player.current.currentTime = at;
        clearReadinessTimer();
        setLoading(false);
      }}
      className={`freshflix-player relative h-full w-full ${!started ? "player-awaiting-frame" : ""}`}
      title={title}
      src={youtube ? src : { src, type: "video/mp4" }}
      viewType="video"
      streamType="on-demand"
      autoPlay
      playsInline
      controls={false}
      load="eager"
      preload="metadata"
      posterLoad="custom"
      onPlaying={() => { clearReadinessTimer(); setStarted(true); setLoading(false); }}
      onWaiting={() => setLoading(true)}
      onAutoPlayFail={() => setLoading(false)}
      onEnded={() => setLoading(false)}
      onContextMenu={(event) => event.preventDefault()}
      onError={handleError}
      onProviderChange={(provider) => {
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
      <PlayerGestures seek />
      <VideoLoader loading={loading} />
      <DefaultVideoLayout
        noGestures
        colorScheme="dark"
        icons={defaultLayoutIcons}
        smallLayoutWhen={({ width, height }) => width < 768 || height < 380}
        slots={{ downloadButton: null, bufferingIndicator: null,
          beforePlayButton: <MovieSeekButton seconds={-10} />,
          afterPlayButton: <MovieSeekButton seconds={10} />,
        }}
      />
      {overlay}
    </MediaPlayer>
  );
}