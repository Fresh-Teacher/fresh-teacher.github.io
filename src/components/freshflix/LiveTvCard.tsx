import { useImageSources } from '@/hooks/use-image-sources';
import { withCloudflareImages } from '@/lib/cloudflare-media';
import { Link } from '@tanstack/react-router';
import { ChevronRight, RadioTower } from 'lucide-react';
import { ugandaLiveTvChannels, type LiveTvChannel, type LiveTvShelfGroup } from '@/lib/freshflix/live-tv';
import { Button } from './ui/button';
import { ScrollableShelf } from '@/components/ScrollableShelf';

function initials(name: string) {
  return name.split(/\s+/).slice(0, 2).map(word => word[0] ?? '').join('').toUpperCase();
}

// Only the worldwide directory's logos were copied to storage; channels with a region keep their own addresses.
export function LiveTvArtwork({ channel, eager = false }: { channel: LiveTvChannel; eager?: boolean }) {
  const { src, onError, imgRef } = useImageSources(!channel.logo ? [] : channel.region ? [channel.logo] : withCloudflareImages([channel.logo], 'tv'));
  return (
    <div className="live-tv-artwork">
      {src ? (
        <img key={src} ref={imgRef} src={src} alt={`${channel.name} logo`} width={320} height={180} loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : 'auto'} decoding="async" referrerPolicy="no-referrer" onError={onError} />
      ) : (
        <span className="live-tv-artwork-fallback" aria-hidden="true">{initials(channel.name)}</span>
      )}
      <span className="live-tv-status"><span aria-hidden="true" />{channel.schedule === 'scheduled' ? 'Scheduled' : 'Live'}</span>
    </div>
  );
}

export function LiveTvShelf() {
  return (
    <section className="live-tv-shelf" aria-labelledby="live-tv-shelf-title">
      <div className="live-tv-shelf-heading">
        <div>
          <p><RadioTower aria-hidden="true" />Local television</p>
          <h2 id="live-tv-shelf-title"><Link to="/freshflix/live" search={{ country: "UG" }} preload={false}>Ugandan TV Stations<ChevronRight aria-hidden="true" /></Link></h2>
        </div>
        <Link to="/freshflix/live" search={{ country: "UG" }} preload={false} className="live-tv-all-link">All {ugandaLiveTvChannels.length} Ugandan channels</Link>
      </div>
      <ScrollableShelf title="Ugandan TV Stations" className="live-tv-rail no-scrollbar">
        {ugandaLiveTvChannels.map(channel => (
          <Link key={channel.id} to="/freshflix/live" search={{ channel: channel.id }} preload={false} className="live-tv-card live-tv-rail-card" aria-label={`Watch ${channel.name} live`}>
            <LiveTvArtwork channel={channel} />
            <h3>{channel.name}</h3>
            <p>{channel.region} Uganda · {channel.category}</p>
          </Link>
        ))}
      </ScrollableShelf>
    </section>
  );
}

/** A browsable shelf of live channels shown among the movie rows. */
export function LiveTvGroupShelf({ group }: { group: LiveTvShelfGroup }) {
  const headingId = `live-tv-shelf-${group.id}`;
  return (
    <section className="live-tv-shelf" aria-labelledby={headingId}>
      <div className="live-tv-shelf-heading">
        <div>
          <p><RadioTower aria-hidden="true" />{group.eyebrow}</p>
          <h2 id={headingId}><Link to="/freshflix/live" search={group.search} preload={false}>{group.title}<ChevronRight aria-hidden="true" /></Link></h2>
        </div>
        <Link to="/freshflix/live" search={group.search} preload={false} className="live-tv-all-link">See all</Link>
      </div>
      <ScrollableShelf title={group.title} className="live-tv-rail no-scrollbar">
        {group.channels.map(channel => (
          <Link key={channel.id} to="/freshflix/live" search={{ channel: channel.id }} preload={false} className="live-tv-card live-tv-rail-card" aria-label={`Watch ${channel.name} live`}>
            <LiveTvArtwork channel={channel} />
            <h3>{channel.name}</h3>
            <p>{channel.country} · {channel.category}</p>
          </Link>
        ))}
      </ScrollableShelf>
    </section>
  );
}

export function LiveTvChannelCard({ channel, selected, onSelect }: { channel: LiveTvChannel; selected: boolean; onSelect: (id: string) => void }) {
  return (
    <Button variant="ghost" type="button" className="live-tv-card live-tv-grid-card" aria-pressed={selected} aria-label={`Select ${channel.name}`} onClick={() => onSelect(channel.id)}>
      <LiveTvArtwork channel={channel} />
      <span className="live-tv-card-copy">
        <strong>{channel.name}</strong>
        <span>{channel.city || channel.country} · {channel.category}</span>
      </span>
    </Button>
  );
}
