import { EqualizerBars } from '@/components/music/EqualizerBars';
import { createFileRoute, Link, notFound, redirect } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { ChevronRight, ListPlus, Pause, Play } from 'lucide-react';
import { useState } from 'react';
import { artistOptions, musicHead } from '@/lib/music/catalog';
import { homeOptions } from '@/lib/music/home';
import { songInArtist } from '@/lib/music/types';
import { SongArtwork, TrackRow, Section, SongCard, CatalogError, MissingMusic } from '@/components/music/CatalogUI';
import { useMusicPlayer } from '@/components/music/MusicPlayerProvider';
import { ShareButton } from '@/components/music/ShareButton';
import { DownloadButton } from '@/components/music/DownloadButton';
import { Button } from '@/components/ui/button';

export const Route = createFileRoute('/music/song/$artistId/$songId')({ staticData: { sitemap: false },
  beforeLoad: ({ params }) => { if (params.artistId === 'live-radio') throw redirect({ to: '/radio/station/$stationId', params: { stationId: params.songId }, statusCode: 301 }); },
  loader: async ({ context, params }) => {
    const [artist] = await Promise.all([
      context.queryClient.ensureQueryData(artistOptions(params.artistId, params.songId)),
      context.queryClient.ensureQueryData(homeOptions()),
    ]);
    const track = songInArtist(artist, params.songId);
    if (!track) throw notFound();
    return track;
  },
  head: ({ loaderData: track, params }) => {
    const path = `/song/${params.artistId}/${params.songId}`;
    const head = musicHead(
      track ? `${track.title} · ${track.artist}` : 'Song unavailable',
      track ? `Listen to ${track.title} by ${track.artist}, explore more songs and share the track on Fresh Music.` : 'This song is unavailable on Fresh Music.',
      track?.cover,
      path,
      'music.song',
    );
    return {
      ...head,
      meta: track ? head.meta : [...head.meta, { name: 'robots', content: 'noindex' }],
      scripts: track ? [{
        type: 'application/ld+json',
        children: JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'MusicRecording',
          name: track.title,
          byArtist: { '@type': 'MusicGroup', name: track.artist },
          ...(track.cover.startsWith('https://') ? { image: track.cover } : {}),
          audio: { '@type': 'AudioObject', contentUrl: track.audioUrl, encodingFormat: 'audio/mpeg' },
        }),
      }, {
        type: 'application/ld+json',
        children: JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Discover', item: '/' },
            { '@type': 'ListItem', position: 2, name: track.artist, item: `/artist/${track.artistId}` },
            { '@type': 'ListItem', position: 3, name: track.title },
          ],
        }),
      }] : [],
    };
  },
  component: SongPage,
  errorComponent: CatalogError,
  notFoundComponent: MissingMusic,
});

function SongPage() {
  const { artistId, songId } = Route.useParams();
  const { data: artist } = useSuspenseQuery(artistOptions(artistId, songId));
  const { data: home } = useSuspenseQuery(homeOptions());
  const track = songInArtist(artist, songId);
  const player = useMusicPlayer();
  const [added, setAdded] = useState(false);
  if (!track) return <MissingMusic />;

  const active = player.currentTrack?.id === track.id && player.currentTrack.artistId === track.artistId;
  const isRadio = track.kind === 'radio';
  const moreFromArtist = artist.tracks.filter(song => song.id !== songId).slice(0, 6);
  const recommendations = home.featured.filter(song => song.artistId !== artistId || song.id !== songId).slice(0, 6);

  return <>
    <nav className="breadcrumbs" aria-label="Breadcrumb">
      <Link to="/music">Discover</Link><ChevronRight aria-hidden="true" />
      <Link to="/music/artist/$artistId" params={{ artistId }}>{artist.name}</Link><ChevronRight aria-hidden="true" />
      <span aria-current="page">{track.title}</span>
    </nav>

    <div className="profile-header song-profile">
      <SongArtwork track={track} name={`${track.title} cover artwork`} className="song-profile-art" />
      <div className="min-w-0">
        <p className="profile-kicker">{isRadio ? (track.station?.status === 'scheduled' ? 'Scheduled station · Audio stream' : 'Live station · Audio stream') : 'Song · Audio stream'}</p>
        <h1>{track.title}</h1>
        <Link to="/music/artist/$artistId" params={{ artistId }} className="profile-artist-link">{artist.name}</Link>
        <p className="profile-summary">{isRadio && track.station
          ? `Broadcasting on ${track.station.frequency} from ${track.station.location}. Listen live now, or share the station page.`
          : 'Listen now, add this song to your queue, or share its dedicated page.'}</p>
        <div className="profile-actions">
          <Button onClick={() => active ? player.toggle() : player.playTrack(track, artist.tracks)} disabled={!track.audioUrl}>
            {active && player.isLoading ? <EqualizerBars /> : active && player.isPlaying ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
            {active && player.isPlaying ? (isRadio ? 'Pause station' : 'Pause song') : isRadio ? 'Play station' : 'Play song'}
          </Button>
          <Button variant="outline" disabled={!track.audioUrl} aria-label={added ? (isRadio ? 'Station added to queue' : 'Song added to queue') : (isRadio ? 'Add station to queue' : 'Add song to queue')} onClick={() => { player.addToQueue(track); setAdded(true); }}>
            <ListPlus />{added ? 'Added to queue' : 'Add to queue'}
          </Button>
          <ShareButton title={`${track.title} — ${track.artist}`} label={isRadio ? 'Share station' : 'Share song'} />
          {!isRadio && <DownloadButton key={`${track.artistId}-${track.id}`} track={track} />}
        </div>
      </div>
    </div>

    <section className="song-information" aria-labelledby="about-song">
      <div>
        <p className="section-eyebrow">Listen and discover</p>
        <h2 id="about-song">{isRadio ? 'About this station' : 'About this song'}</h2>
        <p>{isRadio
          ? `“${track.title}” broadcasts from ${track.station?.location ?? 'its transmitter'} on the Fresh Music live station list. Start it here without leaving the page, then keep browsing while it plays.`
          : `“${track.title}” is a track by ${artist.name} in the Fresh Music listening collection. Start it here without leaving the page, then continue browsing while the music plays.`}</p>
      </div>
      <dl className="song-facts">
        <div><dt>{isRadio ? 'Station' : 'Artist'}</dt><dd><Link to="/music/artist/$artistId" params={{ artistId }}>{artist.name}</Link></dd></div>
        <div><dt>Media</dt><dd>{track.audioUrl ? 'Audio stream' : 'Audio unavailable'}</dd></div>
        {isRadio && track.station && <div><dt>Frequency</dt><dd>{track.station.frequency} · {track.station.location}</dd></div>}
        <div><dt>Collection</dt><dd>{isRadio ? 'Fresh Music live station list' : 'Fresh Music music catalog'}</dd></div>
      </dl>
    </section>

    {moreFromArtist.length > 0 && <Section title={`More from ${artist.name}`}>
      <div className="track-list">{moreFromArtist.map((song, index) => <TrackRow key={song.id} track={song} index={index} queue={artist.tracks} />)}</div>
      <Button asChild variant="outline" className="mt-5"><Link to="/music/artist/$artistId" params={{ artistId }}>View all {artist.tracks.length.toLocaleString()} songs</Link></Button>
    </Section>}

    {recommendations.length > 0 && <Section title="More music to explore">
      <div className="music-shelf related-shelf">{recommendations.map(song => <SongCard key={`${song.artistId}-${song.id}`} track={song} queue={home.featured} />)}</div>
    </Section>}
  </>;
}
