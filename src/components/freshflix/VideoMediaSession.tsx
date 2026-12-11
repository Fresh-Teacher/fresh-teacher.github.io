import { useEffect, useState } from 'react';
import { useMediaPlayer, useMediaRemote, useMediaState } from '@vidstack/react';
import { closeDock, stepDockChannel } from '@/lib/freshflix/video-dock';
import { PAUSE_VIDEO_EVENT } from '@/lib/playback';

/** Revoke startup autoplay even if the provider is not ready to accept pause yet. */
export function useVideoAutoPlay(identity: string) {
  const [autoPlay, setAutoPlay] = useState(true);
  useEffect(() => {
    setAutoPlay(true);
    const cancel = () => setAutoPlay(false);
    window.addEventListener(PAUSE_VIDEO_EVENT, cancel);
    return () => window.removeEventListener(PAUSE_VIDEO_EVENT, cancel);
  }, [identity]);
  return autoPlay;
}

/** Cancel queued Vidstack autoplay as well as active playback when audio starts. */
export function VideoPauseListener() {
  const player = useMediaPlayer();
  useEffect(() => {
    const pause = () => player?.pause();
    window.addEventListener(PAUSE_VIDEO_EVENT, pause);
    return () => window.removeEventListener(PAUSE_VIDEO_EVENT, pause);
  }, [player]);
  return null;
}

/** Expose the persistent video to lock-screen, headset and notification controls. */
export function VideoMediaSession({ title, live = false }: { title: string; live?: boolean }) {
  const player = useMediaPlayer();
  const remote = useMediaRemote();
  const paused = useMediaState('paused');

  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    const session = navigator.mediaSession;
    if (typeof MediaMetadata !== 'undefined') {
      session.metadata = new MediaMetadata({ title, artist: 'Fresh TV', album: live ? 'Live television' : 'Movies' });
    }
    const handlers: [MediaSessionAction, MediaSessionActionHandler][] = [
      ['play', () => remote.play()],
      ['pause', () => remote.pause()],
      ['stop', closeDock],
    ];
    if (live) handlers.push(['previoustrack', () => stepDockChannel(-1)], ['nexttrack', () => stepDockChannel(1)]);
    if (!live) {
      handlers.push(
        ['seekbackward', details => remote.seek(Math.max(0, (player?.currentTime ?? 0) - (details.seekOffset ?? 10)))],
        ['seekforward', details => remote.seek((player?.currentTime ?? 0) + (details.seekOffset ?? 10))],
        ['seekto', details => { if (details.seekTime !== undefined) remote.seek(details.seekTime); }],
      );
    }
    const installed: MediaSessionAction[] = [];
    for (const [action, handler] of handlers) {
      try {
        session.setActionHandler(action, handler);
        installed.push(action);
      } catch {
        // Browsers reject actions they do not support; the remaining controls still work.
      }
    }
    return () => {
      for (const action of installed) {
        try { session.setActionHandler(action, null); } catch { /* Unsupported on this browser. */ }
      }
      if (session.metadata?.title === title) session.metadata = null;
    };
  }, [live, player, remote, title]);

  useEffect(() => {
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = paused ? 'paused' : 'playing';
  }, [paused]);

  return null;
}
