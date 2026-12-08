import { createFileRoute, Link } from '@tanstack/react-router';
import { musicHead } from '@/lib/music/catalog';
import { InfoPage, InfoSection } from '@/components/music/InfoPage';
import { Button } from '@/components/ui/button';

export const Route = createFileRoute('/radio/about')({ staticData: { sitemap: false },
  head: () => musicHead('About Fresh Radio', 'Learn how Fresh Radio helps listeners discover artists and songs from its Ugandan music collection.', undefined, '/about'),
  component: AboutPage,
});

function AboutPage() {
  return <InfoPage eyebrow="About the collection" title="A dedicated home for discovering Ugandan music" introduction="Fresh Radio brings artists and songs together in a browsable listening collection, with instant playback and dedicated pages made for sharing.">
    <InfoSection title="Listen your way">
      <p>Play a song directly from a music shelf, open its song page for more detail, or explore an artist’s full collection. The shared player keeps your music going as you move between pages.</p>
    </InfoSection>
    <InfoSection title="Discover without the guesswork">
      <p>Homepage selections are editorial collections, not live popularity charts. Search, artist pages and related music give you several ways to find your next track.</p>
    </InfoSection>
    <InfoSection title="Music information">
      <p>Song titles, artist names, artwork and audio availability come from the supplied catalog. Fresh Radio does not invent release dates, writing credits, biographies or chart positions when those details are unavailable.</p>
    </InfoSection>
    <InfoSection title="Start exploring">
      <p>Browse the artist directory or return to the homepage for editorial selections and discovery collections.</p>
      <div className="info-actions"><Button asChild><Link to="/radio/artists" search={{ letter: 'All', q: '', page: 1 }}>Browse artists</Link></Button><Button asChild variant="outline"><Link to="/radio">Discover music</Link></Button></div>
    </InfoSection>
  </InfoPage>;
}
