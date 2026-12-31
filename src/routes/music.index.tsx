import { PageAd } from '@/components/page-ad';
import { EqualizerBars } from '@/components/music/EqualizerBars';
import { PlatformStats, getRadioStats } from '@/components/PlatformStats';
import { createFileRoute, Link } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { useFeaturedCarousel } from '@/hooks/use-featured-carousel';
import { ArrowRight, AudioLines, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { homeOptions } from '@/lib/music/home';
import { musicHead } from '@/lib/music/catalog';
import { ArtistCard, SongCard, SongArtwork, CatalogError, MissingMusic } from '@/components/music/CatalogUI';
import { HomeShelf, HomeCountdown, HomeDiscovery, QuickPick, HomeMix } from '@/components/music/HomeShelves';
import { openFullPlayer, useMusicPlayer } from '@/components/music/MusicPlayerProvider';
import { Button } from '@/components/ui/button';
import { LazyMount } from '@/components/LazyMount';
import { FeaturedStations } from '@/components/shared/FeaturedStations';
import { resolveArtwork } from '@/lib/music/artwork';

export const Route = createFileRoute('/music/')({ staticData: { sitemap: true },
  loader: ({ context }) => context.queryClient.ensureQueryData(homeOptions()),
  head: ({ loaderData }) => musicHead('Ugandan songs & artists', 'Explore Ugandan icons, Lugaflow, gospel, dancehall and thousands of songs on Fresh Music.', loaderData?.featured[0]?.cover ? resolveArtwork(loaderData.featured[0].cover) : undefined, '/'),
  component: Discover, errorComponent: CatalogError, notFoundComponent: MissingMusic,
});

function Discover() {
  const { data } = useSuspenseQuery(homeOptions());
  const slides = data.featured.slice(0, 5).map(track => ({
    id: `${track.artistId}/${track.id}`, title: track.title, logo: track.cover,
    imageSources: [...new Set([resolveArtwork(track.cover), track.cover])].filter(Boolean),
    imageAlt: `${track.title} artwork`, eyebrow: 'Fresh Music · The sound of Uganda', metadata: track.artist,
    location: '', scheduled: false, detail: `Discover ${track.artist} and more Ugandan songs in Fresh Music.`,
    action: <Link to="/music/song/$artistId/$songId" params={{ artistId: track.artistId, songId: track.id }} preload={false} className="freshflix-featured-watch"><Play size={18} fill="currentColor" />Listen</Link>,
  }));
  return <div className="home-page">
    <h1 className="sr-only">Fresh Music: Ugandan songs and artists</h1>
    <FeaturedStations stations={slides} label="Fresh Music" backdrop itemLabel="song" />
    <PageAd />
    <header className="home-intro"><div><p className="home-eyebrow"><AudioLines className="size-4" />The sound of Uganda</p><h2>Explore Fresh Music</h2></div><Link to="/music/artists" search={{ letter: 'All', q: '', page: 1 }} className="home-catalog-link"><span>{data.totalTracks.toLocaleString()} songs<br />{data.totalArtists.toLocaleString()} artists</span><ArrowRight className="size-4" /></Link></header>
    <section className="home-quick-section" aria-label="Quick picks"><h2>Quick picks</h2><div className="home-quick-grid">{data.quick.map(track => <QuickPick key={`${track.artistId}-${track.id}`} track={track} queue={data.quick} />)}</div></section>
    <LazyMount><HomeShelf title="In the spotlight" eyebrow="The Fresh Music selection" seeAll={<Link to="/music/top-100" search={{ page: 1 }} className="see-all-link">See all</Link>}>{data.featured.map(track => <SongCard key={`${track.artistId}-${track.id}`} track={track} queue={data.featured} />)}</HomeShelf></LazyMount>
    <LazyMount><section className="home-section"><div className="home-section-heading"><div><p className="home-eyebrow">From Kampala and beyond</p><h2>Find your sound</h2></div></div><div className="home-mix-grid">{data.collections.map(collection => <HomeMix key={collection.id} collection={collection} />)}</div></section></LazyMount>
    <LazyMount><HomeCountdown tracks={data.countdown} /></LazyMount>
    <LazyMount><HomeShelf title="Artists you love" eyebrow="Explore their catalogs" artist seeAll={<Link to="/music/artists" search={{ letter: 'All', q: '', page: 1 }} className="see-all-link">See all</Link>}>{data.artists.map(artist => <ArtistCard key={artist.id} artist={artist} />)}</HomeShelf></LazyMount>
    <LazyMount>{data.collections.slice(0, 2).map(collection => <HomeShelf key={collection.id} title={collection.title} seeAll={<Link to="/music/mix/$mixId" params={{ mixId: collection.id }} search={{ page: 1 }} className="see-all-link">See all</Link>}>{collection.tracks.slice(0, 12).map(track => <SongCard key={`${track.artistId}-${track.id}`} track={track} queue={collection.tracks} />)}</HomeShelf>)}</LazyMount>
    <LazyMount><HomeShelf title="Ugandan icons" eyebrow="The voices that shaped the sound" artist seeAll={<Link to="/music/artists" search={{ letter: 'All', q: '', page: 1 }} className="see-all-link">See all</Link>}>{data.icons.map(artist => <ArtistCard key={artist.id} artist={artist} />)}</HomeShelf></LazyMount>
    <LazyMount>{data.collections.slice(2).map(collection => <HomeShelf key={collection.id} title={collection.title} seeAll={<Link to="/music/mix/$mixId" params={{ mixId: collection.id }} search={{ page: 1 }} className="see-all-link">See all</Link>}>{collection.tracks.slice(0, 12).map(track => <SongCard key={`${track.artistId}-${track.id}`} track={track} queue={collection.tracks} />)}</HomeShelf>)}</LazyMount>
    <LazyMount><HomeDiscovery initial={data.discovery} /></LazyMount>
    <div className="catalog-total"><span>More music. More Uganda.</span><Button asChild variant="outline"><Link to="/music/artists" search={{ letter: 'All', q: '', page: 1 }}>All artists<ArrowRight /></Link></Button></div>
  </div>;
}