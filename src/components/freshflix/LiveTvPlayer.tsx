import { useEffect, useRef, useState } from 'react';
import { isHLSProvider, isVideoProvider, MediaPlayer, MediaProvider, type MediaPlayerInstance } from '@vidstack/react';
import type { LiveTvChannel } from '@/lib/freshflix/live-tv';
import { VideoLoader } from './VideoLoader';
import { PlayerGestures } from './PlayerGestures';
import { LiveTvControls } from './LiveTvControls';
import { dockOnLeave, rememberHref } from '@/lib/freshflix/video-dock';
import type { ReactNode } from 'react';

export default function LiveTvPlayer({ channel, onError, onChannelChange, mini = false, overlay }: { channel: LiveTvChannel; onError: () => void; onChannelChange?: (id: string) => void; mini?: boolean; overlay?: ReactNode }) {
  const playing = useRef(false);
  useEffect(() => {
    if (mini) return;
    const path = rememberHref();
    return () => dockOnLeave(path, playing.current, (href, p) => ({ kind: 'live', channel, href, path: p }));
  }, [channel.id]);
  const [loading, setLoading] = useState(true);
  const [restart, setRestart] = useState(0);
  const player = useRef<MediaPlayerInstance>(null);
  const retries = useRef(0);
  const retryTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const failed = useRef(false);
  const errorCallback = useRef(onError);
  useEffect(() => { errorCallback.current = onError; }, [onError]);
  useEffect(() => {
    failed.current = false;
    retries.current = 0;
    setLoading(true);
    return () => { if (retryTimer.current !== null) clearTimeout(retryTimer.current); };
  }, [channel.id]);

  const handleError = () => {
    if (failed.current) return;
    if (retryTimer.current !== null) return;
    if (retries.current < 1) {
      retries.current += 1;
      setLoading(true);
      retryTimer.current = setTimeout(() => {
        retryTimer.current = null;
        setRestart(value => value + 1);
      }, 1000);
      return;
    }
    setLoading(false);
    failed.current = true;
    errorCallback.current();
  };

  useEffect(() => {
    if (!loading) return;
    const timer = setTimeout(handleError, 30000);
    return () => clearTimeout(timer);
  }, [loading, restart, channel.id]);

  return (
    <MediaPlayer
      key={`${channel.id}-${restart}`}
      ref={player}
      className="freshflix-player live-tv-player relative h-full w-full"
      title={`${channel.name} live`}
      src={{ src: channel.streamUrl, type: 'application/x-mpegurl' }}
      viewType="video"
      streamType="live"
      autoPlay
      playsInline
      controls={false}
      load="eager"
      preload="auto"
      posterLoad="custom"
      onPlaying={() => setLoading(false)}
      onWaiting={() => setLoading(true)}
      // A blocked autoplay attempt must leave Play available, not synchronously retry
      // inside Vidstack's failure event (which can recurse before a feed is ready).
      onAutoPlayFail={() => setLoading(false)}
      onPlay={() => { playing.current = true; }}
      onPause={() => { playing.current = false; setLoading(false); }}
      onError={handleError}
      onProviderChange={provider => {
        if (isVideoProvider(provider)) provider.video.setAttribute('autopictureinpicture', '');
        if (!isHLSProvider(provider)) return;
        provider.library = () => import('hls.js');
        provider.config = {
          startLevel: -1,
          abrEwmaDefaultEstimate: 500000,
          capLevelToPlayerSize: true,
          maxBufferLength: 20,
          backBufferLength: 15,
          liveSyncDurationCount: 3,
          liveMaxLatencyDurationCount: 6,
        };
      }}
    >
      <MediaProvider />
      <PlayerGestures />
      <VideoLoader loading={loading} />
      {mini ? overlay : <LiveTvControls channel={channel} {...(onChannelChange ? { onChannelChange } : {})} />}
    </MediaPlayer>
  );
}
