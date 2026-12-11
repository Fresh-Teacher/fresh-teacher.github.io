import { useEffect, useRef, useState } from 'react';
import { useMediaRemote, useMediaState } from '@vidstack/react';
import { DefaultVideoLayout, defaultLayoutIcons } from '@vidstack/react/player/layouts/default';
import { Gauge, RadioTower, X } from 'lucide-react';
import { setDataSaver, useDataSaver } from '@/hooks/use-data-saver';
import { Button } from './ui/button';
import { LiveTvArtwork } from './LiveTvCard';
import { PlayerPictureInPicture } from './PlayerPictureInPicture';
import { liveTvChannelsInCountry, type LiveTvChannel } from '@/lib/freshflix/live-tv';

export function LiveTvControls({ channel, onChannelChange, channels }: { channel: LiveTvChannel; onChannelChange?: (id: string) => void; channels?: LiveTvChannel[] }) {
  const [open, setOpen] = useState(false);
  const [limit, setLimit] = useState(24);
  const countryChannels = liveTvChannelsInCountry(channel.countryCode, channels);
  const currentIndex = countryChannels.findIndex(station => station.id === channel.id);
  const start = Math.max(0, currentIndex - 8);
  const trayChannels = countryChannels.slice(start, start + limit);
  useEffect(() => { setLimit(24); }, [channel.id]);
  const saver = useDataSaver();
  const saverLabel = saver ? 'Low data on (about 4 MB per minute). Switch to high quality (up to 25 MB per minute)' : 'High quality on (up to 25 MB per minute). Switch to low data (about 4 MB per minute)';
  const saverButton = (
    <Button variant="ghost" className="vds-button freshflix-data-saver" aria-pressed={saver} aria-label={saverLabel} title={saverLabel}
      onClick={() => setDataSaver(!saver)}><Gauge aria-hidden="true" /><span className="text-xs font-semibold">{saver ? 'Low data' : 'HD'}</span></Button>
  );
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
        slots={{ pipButton: <PlayerPictureInPicture />, smallLayout: { topControlsGroupEnd: <PlayerPictureInPicture /> }, downloadButton: null, bufferingIndicator: null, liveButton: indicator,
          beforeFullscreenButton: <>{saverButton}{onChannelChange ? (
            <Button ref={toggle} variant="ghost" size="icon" className="vds-button freshflix-channel-toggle"
              aria-label="Switch TV channel" title="Switch TV channel" aria-expanded={open} aria-controls="freshflix-channel-tray"
              onClick={() => setOpen(value => !value)}><RadioTower aria-hidden="true" /></Button>
          ) : null}</>,
        }}
      />
      {open && visible && onChannelChange && (
        <div ref={tray} id="freshflix-channel-tray" className="freshflix-channel-tray" role="region" aria-label="TV channels"
          onKeyDown={event => { if (event.key === 'Escape') { event.stopPropagation(); close(); } }}>
          <div className="freshflix-channel-tray-heading"><strong>Channels</strong>
            <Button variant="ghost" size="icon" aria-label="Close channel switcher" onClick={close}><X aria-hidden="true" /></Button>
          </div>
          <div className="freshflix-channel-tray-rail">
            {trayChannels.map(station => (
              <Button key={station.id} variant="ghost" className="freshflix-channel-option" aria-label={`Watch ${station.name}`}
                aria-pressed={station.id === channel.id} onClick={() => { setOpen(false); onChannelChange(station.id); }}>
                <LiveTvArtwork channel={station} /><span>{station.name}</span>
              </Button>
            ))}
            {start + limit < countryChannels.length && <Button variant="ghost" onClick={() => setLimit(value => value + 24)}>More channels</Button>}
          </div>
        </div>
      )}
    </>
  );
}