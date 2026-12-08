import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ChevronRight, RadioTower } from 'lucide-react';
import { featuredLiveTvChannels, liveTvChannels, type LiveTvChannel } from '@/lib/freshflix/live-tv';

function initials(name: string) {
  return name.split(/\s+/).slice(0, 2).map(word => word[0] ?? '').join('').toUpperCase();
}

export function LiveTvArtwork({ channel, eager = false }: { channel: LiveTvChannel; eager?: boolean }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="live-tv-artwork">
      {channel.logo && !failed ? (
        <img src={channel.logo} alt={`${channel.name} logo`} width={320} height={180} loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : 'auto'} decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(true)} />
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
          <p><RadioTower aria-hidden="true" />Ugandan television</p>
          <h2 id="live-tv-shelf-title"><Link to="/freshflix/live" preload={false}>Live TV<ChevronRight aria-hidden="true" /></Link></h2>
        </div>
        <Link to="/freshflix/live" preload={false} className="live-tv-all-link">All {liveTvChannels.length} channels</Link>
      </div>
      <div className="live-tv-rail no-scrollbar">
        {featuredLiveTvChannels.map(channel => (
          <Link key={channel.id} to="/freshflix/live" search={{ channel: channel.id }} preload={false} className="live-tv-card live-tv-rail-card" aria-label={`Watch ${channel.name} live`}>
            <LiveTvArtwork channel={channel} />
            <h3>{channel.name}</h3>
            <p>{channel.region} Uganda · {channel.category}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function LiveTvChannelCard({ channel, selected, onSelect }: { channel: LiveTvChannel; selected: boolean; onSelect: (id: string) => void }) {
  return (
    <button type="button" className="live-tv-card live-tv-grid-card" aria-pressed={selected} aria-label={`Select ${channel.name}`} onClick={() => onSelect(channel.id)}>
      <LiveTvArtwork channel={channel} />
      <span className="live-tv-card-copy">
        <strong>{channel.name}</strong>
        <span>{channel.city} · {channel.category}</span>
      </span>
    </button>
  );
}
