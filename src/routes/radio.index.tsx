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
import { LocalRadioShelf, LiveRadioShelf, StationGroupShelf } from '@/components/music/LiveStations';
import { heroStations, stationShelfGroups } from '@/lib/music/live-stations';

export const Route = createFileRoute('/radio/')({ staticData: { sitemap: false },
  loader: ({ context }) => context.queryClient.ensureQueryData(homeOptions()),
  head: () => musicHead('Worldwide radio & Ugandan music', 'Explore international live radio by country alongside Fresh Radio’s Ugandan icons, Lugaflow, gospel, dancehall and thousands of songs.', heroStations[0]?.cover, '/'),
  component: Discover, errorComponent: CatalogError, notFoundComponent: MissingMusic,
});

function Discover() {
  const { data } = useSuspenseQuery(homeOptions());
  const player = useMusicPlayer();
  const featured = heroStations;
  const carousel = useFeaturedCarousel(featured.length);
  const { active, move } = carousel;
  const { genres, continents } = stationShelfGroups();
  const radio = (list: typeof genres) => list.map(group => <StationGroupShelf key={group.id} group={group} />);
  return <div className="home-page">
    <h1 className="sr-only">Fresh Radio: worldwide radio and Ugandan music</h1>
    <section className="spotlight" aria-label="Top radio stations" aria-roledescription="carousel"
      onMouseEnter={() => { if (window.matchMedia('(hover: hover)').matches) carousel.setHovered(true); }}
      onMouseLeave={() => carousel.setHovered(false)}
      onFocusCapture={() => carousel.setFocused(true)}
      onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) carousel.setFocused(false); }}
      onKeyDown={event => {
        if (event.key === 'ArrowRight') { event.preventDefault(); move(active + 1); }
        if (event.key === 'ArrowLeft') { event.preventDefault(); move(active - 1); }
      }}>
      <div className="spotlight-viewport" ref={carousel.viewport}><div className="spotlight-rail">
        {featured.map((t, i) => <article key={t.id} className="spotlight-slide" aria-roledescription="slide" aria-label={`${i + 1} of ${featured.length}`} inert={i !== active}>
          <SongArtwork track={t} className="spotlight-art" />
          <div className="spotlight-caption">
            <div className="min-w-0">
              <p className="spotlight-label">{t.station?.region} Uganda · Live</p>
              <Link to="/radio/live" className="spotlight-title">{t.title}</Link>
              <p className="truncate text-sm text-muted-foreground">{t.artist}</p>
            </div>
            {(() => { const on = player.currentTrack?.kind === 'radio' && player.currentTrack.id === t.id; const busy = on && (player.isPlaying || player.isLoading); return <Button className="rounded-full shrink-0 spotlight-play" size="icon" aria-label={`${busy ? 'Pause' : 'Listen to'} ${t.title} live`} onClick={() => { if (on) player.toggle(); else { player.playTrack(t); openFullPlayer(); } }}>{on && player.isLoading ? <EqualizerBars /> : busy ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}</Button>; })()}
          </div>
        </article>)}
      </div></div>
      <div className="carousel-controls">
        <Button variant="ghost" size="icon" className="carousel-arrow" aria-label="Previous station" onClick={() => move(active - 1)}><ChevronLeft /></Button>
        {featured.map((t, i) => <Button key={t.id} variant="ghost" size="icon" className={`carousel-dot ${i === active ? 'active' : ''}`} aria-label={`Show station ${i + 1}`} aria-pressed={i === active} onClick={() => move(i)}><span /></Button>)}
        <Button variant="ghost" size="icon" className="carousel-arrow" aria-label="Next station" onClick={() => move(active + 1)}><ChevronRight /></Button>
        {!carousel.reducedMotion && <Button variant="ghost" size="icon" className="carousel-arrow" aria-label={carousel.paused ? 'Resume slideshow' : 'Pause slideshow'} title={carousel.paused ? 'Resume slideshow' : 'Pause slideshow'} onClick={() => carousel.setPaused(!carousel.paused)}>{carousel.paused ? <Play /> : <Pause />}</Button>}
      </div>
    </section>
    <PlatformStats name="Fresh Radio" stats={getRadioStats(data.totalTracks, data.totalArtists)} />
    <LocalRadioShelf />
    <LiveRadioShelf />
    <PageAd />
    <header className="home-intro"><div><p className="home-eyebrow"><AudioLines className="size-4" />The sound of Uganda</p><h2>Explore Fresh Radio</h2></div><Link to="/radio/artists" search={{ letter: 'All', q: '', page: 1 }} className="home-catalog-link"><span>{data.totalTracks.toLocaleString()} songs<br />{data.totalArtists.toLocaleString()} artists</span><ArrowRight className="size-4" /></Link></header>
    <section className="home-quick-section" aria-label="Quick picks"><h2>Quick picks</h2><div className="home-quick-grid">{data.quick.map(track => <QuickPick key={`${track.artistId}-${track.id}`} track={track} queue={data.quick} />)}</div></section>
    <LazyMount>{radio(genres.slice(0, 2))}</LazyMount>
    <LazyMount><HomeShelf title="In the spotlight" eyebrow="The Fresh Radio selection" seeAll={<Link to="/radio/top-100" search={{ page: 1 }} className="see-all-link">See all</Link>}>{data.featured.map(track => <SongCard key={`${track.artistId}-${track.id}`} track={track} queue={data.featured} />)}</HomeShelf></LazyMount>
    <LazyMount><section className="home-section"><div className="home-section-heading"><div><p className="home-eyebrow">From Kampala and beyond</p><h2>Find your sound</h2></div></div><div className="home-mix-grid">{data.collections.map(collection => <HomeMix key={collection.id} collection={collection} />)}</div></section></LazyMount>
    <LazyMount>{radio(continents.slice(0, 2))}</LazyMount>
    <LazyMount><HomeCountdown tracks={data.countdown} /></LazyMount>
    <LazyMount>{radio(genres.slice(2))}</LazyMount>
    <LazyMount><HomeShelf title="Artists you love" eyebrow="Explore their catalogs" artist seeAll={<Link to="/radio/artists" search={{ letter: 'All', q: '', page: 1 }} className="see-all-link">See all</Link>}>{data.artists.map(artist => <ArtistCard key={artist.id} artist={artist} />)}</HomeShelf></LazyMount>
    <LazyMount>{data.collections.slice(0, 2).map(collection => <HomeShelf key={collection.id} title={collection.title} seeAll={<Link to="/radio/mix/$mixId" params={{ mixId: collection.id }} search={{ page: 1 }} className="see-all-link">See all</Link>}>{collection.tracks.slice(0, 12).map(track => <SongCard key={`${track.artistId}-${track.id}`} track={track} queue={collection.tracks} />)}</HomeShelf>)}</LazyMount>
    <LazyMount><HomeShelf title="Ugandan icons" eyebrow="The voices that shaped the sound" artist seeAll={<Link to="/radio/artists" search={{ letter: 'All', q: '', page: 1 }} className="see-all-link">See all</Link>}>{data.icons.map(artist => <ArtistCard key={artist.id} artist={artist} />)}</HomeShelf></LazyMount>
    <LazyMount>{data.collections.slice(2).map(collection => <HomeShelf key={collection.id} title={collection.title} seeAll={<Link to="/radio/mix/$mixId" params={{ mixId: collection.id }} search={{ page: 1 }} className="see-all-link">See all</Link>}>{collection.tracks.slice(0, 12).map(track => <SongCard key={`${track.artistId}-${track.id}`} track={track} queue={collection.tracks} />)}</HomeShelf>)}</LazyMount>
    <LazyMount>{radio(continents.slice(2))}</LazyMount>
    <LazyMount><HomeDiscovery initial={data.discovery} /></LazyMount>
    <div className="catalog-total"><span>More music. More Uganda.</span><Button asChild variant="outline"><Link to="/radio/artists" search={{ letter: 'All', q: '', page: 1 }}>All artists<ArrowRight /></Link></Button></div>
  </div>;
}
