import { createFileRoute, Link, redirect } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { ChevronRight, Play, Search, Shuffle } from 'lucide-react';
import { artistOptions, musicHead } from '@/lib/music/catalog';
import { LIVE_RADIO_ARTIST_ID } from '@/lib/music/types';
import { Artwork, TrackRow, CatalogError, MissingMusic } from '@/components/music/CatalogUI';
import { useMusicPlayer } from '@/components/music/MusicPlayerProvider';
import { ShareButton } from '@/components/music/ShareButton';
import { Button } from '@/components/ui/button';

export const Route = createFileRoute('/music/artist/$artistId')({ staticData: { sitemap: false },
  beforeLoad: ({ params }) => { if (params.artistId === 'live-radio') throw redirect({ to: '/radio', statusCode: 301 }); },
  loader: ({ context, params }) => context.queryClient.ensureQueryData(artistOptions(params.artistId)),
  head: ({ loaderData: artist, params }) => {
    const path = `/artist/${params.artistId}`;
    const head = musicHead(
      artist?.name ?? 'Artist unavailable',
      artist ? `Explore ${artist.name}'s ${artist.tracks.length.toLocaleString()} songs on Fresh Music. Play the collection, find tracks and share the artist page.` : 'This artist is unavailable on Fresh Music.',
      artist?.image,
      path,
      'music.artist',
    );
    return {
      ...head,
      meta: artist ? head.meta : [...head.meta, { name: 'robots', content: 'noindex' }],
      scripts: artist ? [{
        type: 'application/ld+json',
        children: JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'MusicGroup',
          name: artist.name,
          ...(artist.image.startsWith('https://') ? { image: artist.image } : {}),
        }),
      }] : [],
    };
  },
  component: ArtistPage,
  errorComponent: CatalogError,
  notFoundComponent: MissingMusic,
});

function ArtistPage() {
  const { artistId } = Route.useParams();
  const isRadio = artistId === LIVE_RADIO_ARTIST_ID;
  const { data: artist } = useSuspenseQuery(artistOptions(artistId));
  const player = useMusicPlayer();
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(50);
  const tracks = artist.tracks.filter(track => track.title.toLowerCase().includes(query.toLowerCase()));
  const first = artist.tracks[0];

  return <>
    <nav className="breadcrumbs" aria-label="Breadcrumb">
      <Link to="/music">Discover</Link><ChevronRight aria-hidden="true" />
      <Link to="/music/artists" search={{ letter: 'All', q: '', page: 1 }}>Artists</Link><ChevronRight aria-hidden="true" />
      <span aria-current="page">{artist.name}</span>
    </nav>
    <div className="profile-header artist-profile">
      <Artwork src={artist.image} name={`${artist.name} artist portrait`} artist className="artist-profile-art" />
      <div className="min-w-0">
        <p className="profile-kicker">{isRadio ? 'Live station list' : 'Artist'}</p>
        <h1>{artist.name}</h1>
        <p className="profile-summary">{artist.tracks.length.toLocaleString()} {isRadio ? 'stations' : 'songs'} in the Fresh Music collection</p>
        <div className="profile-actions">
          <Button disabled={!first} onClick={() => { if (first) player.playTrack(first, artist.tracks); }}><Play fill="currentColor" />Play all</Button>
          <Button variant="outline" aria-label="Shuffle artist songs" disabled={!first} onClick={() => {
            const track = artist.tracks[Math.floor(Math.random() * artist.tracks.length)];
            if (track) { player.setShuffle(true); player.playTrack(track, artist.tracks); }
          }}><Shuffle />Shuffle</Button>
          <ShareButton title={`${artist.name} on Fresh Music`} label="Share artist" />
        </div>
      </div>
    </div>

    <section className="artist-introduction" aria-labelledby="about-artist">
      <p className="section-eyebrow">Artist collection</p>
      <h2 id="about-artist">Listen to {artist.name}</h2>
      <p>Explore {artist.name}’s tracks in one place. Play the full collection, shuffle the songs, search by title, or open any song’s dedicated page to share it.</p>
    </section>

    <section className="mt-9" aria-labelledby="artist-songs">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
        <h2 id="artist-songs" className="text-xl font-bold">All {isRadio ? 'stations' : 'songs'}</h2>
        <label className="artist-track-search">
          <Search className="size-4 text-muted-foreground" />
          <input aria-label="Search this artist's songs" placeholder="Search songs" value={query} onChange={event => { setQuery(event.target.value); setLimit(50); }} />
        </label>
      </div>
      <div className="track-list">{tracks.slice(0, limit).map((track, index) => <TrackRow key={track.id} track={track} index={index} queue={tracks} />)}</div>
      {!tracks.length && <p className="py-8 text-muted-foreground">{artist.tracks.length ? 'No songs match your search.' : 'No audio is available for this artist yet.'}</p>}
      {tracks.length > limit && <Button variant="outline" className="mt-5" onClick={() => setLimit(value => value + 50)}>Show more songs</Button>}
    </section>
  </>;
}
