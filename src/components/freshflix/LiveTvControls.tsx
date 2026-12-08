import { useEffect, useRef, useState } from 'react';
import { useMediaRemote, useMediaState } from '@vidstack/react';
import { DefaultVideoLayout, defaultLayoutIcons } from '@vidstack/react/player/layouts/default';
import { RadioTower, X } from 'lucide-react';
import { Button } from './ui/button';
import { LiveTvArtwork } from './LiveTvCard';
import { liveTvChannels, type LiveTvChannel } from '@/lib/freshflix/live-tv';

export function LiveTvControls({ channel, onChannelChange }: { channel: LiveTvChannel; onChannelChange?: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const visible = useMediaState('controlsVisible');
  const liveEdge = useMediaState('liveEdge');
  const paused = useMediaState('paused');
  const canPlay = useMediaState('canPlay');
  const remote = useMediaRemote();
  const tray = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    remote.pauseControls();
    tray.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
    tray.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus({ preventScroll: true });
    return () => remote.resumeControls();
  }, [open, remote]);
  useEffect(() => { if (!visible) setOpen(false); }, [visible]);

  const close = () => { setOpen(false); toggle.current?.focus(); };
  const indicator = (
    <Button variant="ghost" className="freshflix-live-indicator" data-live={canPlay && liveEdge && !paused}
      disabled={!canPlay} aria-label={liveEdge && !paused ? 'At live broadcast' : 'Return to live broadcast'}
      title={liveEdge && !paused ? 'At live broadcast' : 'Return to live broadcast'}
      onClick={() => { remote.seekToLiveEdge(); remote.play(); }}>
      <span aria-hidden="true" />LIVE
    </Button>
  );
  return (
    <>
      <DefaultVideoLayout noGestures colorScheme="dark" icons={defaultLayoutIcons}
        smallLayoutWhen={({ width, height }) => width < 768 || height < 380}
        slots={{ downloadButton: null, bufferingIndicator: null, liveButton: indicator,
          beforeFullscreenButton: onChannelChange ? (
            <Button ref={toggle} variant="ghost" size="icon" className="vds-button freshflix-channel-toggle"
              aria-label="Switch TV channel" title="Switch TV channel" aria-expanded={open} aria-controls="freshflix-channel-tray"
              onClick={() => setOpen(value => !value)}><RadioTower aria-hidden="true" /></Button>
          ) : null,
        }}
      />
      {open && visible && onChannelChange && (
        <div ref={tray} id="freshflix-channel-tray" className="freshflix-channel-tray" role="region" aria-label="TV channels"
          onKeyDown={event => { if (event.key === 'Escape') { event.stopPropagation(); close(); } }}>
          <div className="freshflix-channel-tray-heading"><strong>Channels</strong>
            <Button variant="ghost" size="icon" aria-label="Close channel switcher" onClick={close}><X aria-hidden="true" /></Button>
          </div>
          <div className="freshflix-channel-tray-rail">
            {liveTvChannels.map(station => (
              <Button key={station.id} variant="ghost" className="freshflix-channel-option" aria-label={`Watch ${station.name}`}
                aria-pressed={station.id === channel.id} onClick={() => { setOpen(false); onChannelChange(station.id); }}>
                <LiveTvArtwork channel={station} /><span>{station.name}</span>
              </Button>
            ))}
          </div>
        </div>
      )}
    </>
  );
}