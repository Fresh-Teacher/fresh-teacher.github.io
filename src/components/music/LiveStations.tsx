import { Link } from '@tanstack/react-router';
import { Pause, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useImageSources } from '@/hooks/use-image-sources';
import { cloudflareAssetUrl, withCloudflareImages } from '@/lib/cloudflare-media';
import { featuredStations, liveStations, localFeaturedStations, ugandaStations, radioCatalogMetadata, type StationShelfGroup } from '@/lib/music/live-stations';
import type { MusicTrack } from '@/lib/music/types';
import { openFullPlayer, useMusicPlayer } from './MusicPlayerProvider';
import { EqualizerBars } from './EqualizerBars';
import { HomeShelf } from './HomeShelves';

// Confirmed Ugandan logo copies use R2; other local logos retain their source.
function StationLogo({ station }: { station: MusicTrack }) {
  const { src, onError, imgRef } = useImageSources(!station.cover ? [] : station.station?.region ? [...new Set([cloudflareAssetUrl(station.cover), station.cover])] : withCloudflareImages([station.cover], 'radio'));
  if (!src) return <div className="artwork live-station-fallback" aria-hidden="true">{station.title.split(/\s+/).slice(0, 2).map(w => w[0] ?? '').join('').toUpperCase()}</div>;
  return <img className="artwork live-station-logo" key={src} ref={imgRef} src={src} alt={`${station.title} logo`} width={160} height={160} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={onError} />;
}

export function StationCards({ stations = liveStations, variant = 'grid' }: { stations?: MusicTrack[]; variant?: 'grid' | 'row' }) {
  const player = useMusicPlayer();
  const cards = stations.map(station => {
    const active = player.currentTrack?.kind === 'radio' && player.currentTrack.id === station.id;
    const busy = active && (player.isPlaying || player.isLoading);
    return <article className="live-station-card min-w-0" key={station.id}>
      <div className="group relative">
        <Link to="/radio/song/$artistId/$songId" params={{ artistId: station.artistId, songId: station.id }} preload={false} className="block" aria-label={`Open ${station.title} radio page`}><StationLogo station={station} /></Link>
        {station.station?.status && <span className={`absolute left-2 top-2 rounded-full px-2 py-0.5 text-[11px] font-bold ${station.station.status === 'live' ? 'bg-red-600 text-white' : 'bg-background/85 text-foreground'}`}>{station.station.status === 'live' ? 'Live' : 'Scheduled'}</span>}
        <Button size="icon" className="absolute bottom-2 right-2 rounded-full" aria-label={`${busy ? 'Pause' : 'Listen to'} ${station.title}`} title={`${busy ? 'Pause' : 'Listen to'} ${station.title}`} onClick={() => {
          if (active) { player.toggle(); if (!busy) openFullPlayer(); }
          else { player.playTrack(station); openFullPlayer(); }
        }}>{active && player.isLoading ? <EqualizerBars /> : busy ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}</Button>
      </div>
      <h3 className={`mt-3 block truncate py-0.5 text-[15px] font-bold ${active ? 'text-primary' : ''}`} title={station.title}>{station.title}</h3>
      <p className="mt-1 block w-fit max-w-full truncate py-1 text-sm text-muted-foreground" title={`${station.artist} · ${station.station?.genre ?? 'Radio'} · ${station.station?.country ?? 'Uganda'}`}>{station.artist}</p>
    </article>;
  });
  return variant === 'row' ? <>{cards}</> : <div className="home-discovery-grid live-station-grid">{cards}</div>;
}

export function LocalRadioShelf() {
  return <HomeShelf title="Local radios" eyebrow="The voices of Uganda" seeAll={<Link to="/radio/live" preload={false} search={{ country: 'Uganda' }} className="see-all-link">All {ugandaStations.length.toLocaleString('en')} local stations</Link>}>
    <StationCards stations={localFeaturedStations} variant="row" />
  </HomeShelf>;
}

export function LiveRadioShelf() {
  return <HomeShelf title="Live radios" eyebrow="Uganda & the world" seeAll={<Link to="/radio/live" preload={false} className="see-all-link">All {radioCatalogMetadata.totalStations.toLocaleString('en')} stations</Link>}>
    <StationCards stations={featuredStations} variant="row" />
  </HomeShelf>;
}
export function StationGroupShelf({ group }: { group: StationShelfGroup }) {
  return <HomeShelf title={group.title} eyebrow={group.eyebrow} seeAll={<Link to="/radio/live" preload={false} search={group.search} className="see-all-link">See all</Link>}>
    <StationCards stations={group.stations} variant="row" />
  </HomeShelf>;
}
