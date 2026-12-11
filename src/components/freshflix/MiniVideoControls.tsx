import { MuteButton, PlayButton, useMediaState } from '@vidstack/react';
import { Pause, Play, SkipBack, SkipForward, Volume2, VolumeX } from 'lucide-react';

import { PlayerPictureInPicture } from './PlayerPictureInPicture';
import { Button } from './ui/button';
import { stepDockChannel } from '@/lib/freshflix/video-dock';

/** Only the essentials fit a compact window; the full settings menu stays on its page. */
export function MiniVideoControls({ live = false }: { live?: boolean }) {
  const paused = useMediaState('paused');
  const muted = useMediaState('muted');
  return <div className="mini-video-controls">
    <PlayButton className="mini-video-control" aria-label={paused ? 'Play' : 'Pause'} title={paused ? 'Play' : 'Pause'}>{paused ? <Play /> : <Pause />}</PlayButton>
    {live && <Button variant="ghost" size="icon" className="mini-video-control" aria-label="Previous TV channel" title="Previous TV channel" onClick={() => stepDockChannel(-1)}><SkipBack /></Button>}
    {live && <Button variant="ghost" size="icon" className="mini-video-control" aria-label="Next TV channel" title="Next TV channel" onClick={() => stepDockChannel(1)}><SkipForward /></Button>}
    <PlayerPictureInPicture mini />
    <MuteButton className="mini-video-control" aria-label={muted ? 'Unmute' : 'Mute'} title={muted ? 'Unmute' : 'Mute'}>{muted ? <VolumeX /> : <Volume2 />}</MuteButton>
  </div>;
}