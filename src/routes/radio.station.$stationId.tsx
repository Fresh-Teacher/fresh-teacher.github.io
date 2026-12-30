import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { artistOptions } from '@/lib/music/catalog';
import { Artwork, CatalogError, MissingMusic } from '@/components/music/CatalogUI';
import { useMusicPlayer } from '@/components/music/MusicPlayerProvider';
import { Button } from '@/components/ui/button';
import { pageMeta } from '@/lib/site';
export const Route = createFileRoute('/radio/station/$stationId')({
  staticData: { sitemap: false },
  loader: async ({ context, params }) => {
    const artist = await context.queryClient.ensureQueryData(artistOptions('live-radio', params.stationId));
    const track = artist.tracks.find(t => t.id === params.stationId);
    if (!track) throw notFound();
    return track;
  },
  head: ({ loaderData, params }) => pageMeta({ path: `/radio/station/${params.stationId}`, title: `${loaderData?.title ?? 'Station unavailable'} — Fresh Radio`, description: 'Listen to live radio on Fresh Radio and continue browsing while audio plays.', image: loaderData?.cover }),
  errorComponent: CatalogError, notFoundComponent: MissingMusic, component: StationPage,
});
function StationPage() {
  const { stationId } = Route.useParams();
  const { data } = useSuspenseQuery(artistOptions('live-radio', stationId));
  const track = data.tracks.find(t => t.id === stationId);
  const player = useMusicPlayer();
  if (!track) return <MissingMusic />;
  const active = player.currentTrack?.id === track.id && player.currentTrack.kind === 'radio';
  return <><Link to="/radio">Back to live stations</Link><div className="profile-header song-profile"><Artwork src={track.cover} name={track.title} className="song-profile-art" /><div className="min-w-0"><p className="profile-kicker">Live Radio</p><h1>{track.title}</h1><p className="profile-summary">{[track.station?.frequency, track.station?.location, track.station?.country, track.station?.language].filter(Boolean).join(' · ')}</p><Button onClick={() => active ? player.toggle() : player.playTrack(track, data.tracks)}>{active && player.isPlaying ? 'Pause station' : 'Play station'}</Button></div></div><p>Keep listening while you browse other sections. Pause or close the player whenever you wish.</p></>;
}
