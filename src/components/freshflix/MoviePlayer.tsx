import { useEffect, useRef, useState } from "react";
import { isVideoProvider, MediaPlayer, MediaProvider } from "@vidstack/react";
import { DefaultVideoLayout, defaultLayoutIcons } from "@vidstack/react/player/layouts/default";
import { VideoLoader } from "./VideoLoader";

export type MoviePlayerProps = {
  src: string;
  title: string;
  youtube?: boolean;
  onError: () => void;
  onSlowLoadingChange?: (slow: boolean) => void;
};

export default function MoviePlayer({ src, title, youtube = false, onError, onSlowLoadingChange }: MoviePlayerProps) {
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
      onCanPlay={() => { clearReadinessTimer(); setLoading(false); }}
      onAutoPlayFail={() => setLoading(false)}
      onPause={() => setLoading(false)}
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
        }
      }}
    >
      <MediaProvider />
      <VideoLoader loading={loading} />
      <DefaultVideoLayout
        colorScheme="dark"
        icons={defaultLayoutIcons}
        smallLayoutWhen={({ width, height }) => width < 768 || height < 380}
        slots={{ downloadButton: null, bufferingIndicator: null }}
      />
    </MediaPlayer>
  );
}