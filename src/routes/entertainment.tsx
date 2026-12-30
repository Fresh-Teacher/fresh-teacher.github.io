import { createFileRoute, Link, linkOptions } from '@tanstack/react-router';
import { ChevronRight, Clapperboard, Gamepad2, Music2, Radio, Tv, Youtube } from 'lucide-react';
import { pageMeta } from '@/lib/site';

export const Route = createFileRoute('/entertainment')({
  staticData: { sitemap: true },
  head: () => pageMeta({
    path: '/entertainment',
    title: "Entertainment | Fresh Teacher's Platform",
    description: 'Explore movies on FreshFlix, live Fresh Radio and Fresh TV, educational videos on FreshTube, songs on Fresh Music, and Fresh Games.',
  }),
  component: EntertainmentPage,
});

const destinations = [
  { link: linkOptions({ to: '/freshflix', search: { page: 1 } }), name: 'FreshFlix', description: 'Discover movies and series', tone: 'flix', Icon: Clapperboard, live: false },
  { link: linkOptions({ to: '/tv', search: {} }), name: 'Fresh TV', description: 'Watch live television channels', tone: 'tv', Icon: Tv, live: true },
  { link: linkOptions({ to: '/tube' }), name: 'FreshTube', description: 'Explore educational videos', tone: 'tube', Icon: Youtube, live: false },
  { link: linkOptions({ to: '/music' }), name: 'Fresh Music', description: 'Find songs and musicians', tone: 'music', Icon: Music2, live: false },
  { link: linkOptions({ to: '/radio', search: {} }), name: 'Fresh Radio', description: 'Listen to live radio stations', tone: 'radio', Icon: Radio, live: true },
  { link: linkOptions({ to: '/games' }), name: 'Fresh Games', description: 'Play and discover online games', tone: 'games', Icon: Gamepad2, live: false },
] as const;

function EntertainmentPage() {
  return <section className="entertainment-page" aria-labelledby="entertainment-title">
    <header className="entertainment-heading">
      <p className="entertainment-eyebrow">Fresh Teacher's Platform</p>
      <h1 id="entertainment-title">Entertainment</h1>
      <p>Listen, watch or play. Choose your next stop.</p>
    </header>
    <div className="entertainment-grid">
      {destinations.map(({ link, name, description, tone, Icon, live }) => (
        <Link key={name} {...link} className="entertainment-card" data-tone={tone} aria-label={name}>
          <span className="entertainment-card-icon">
            <Icon aria-hidden="true" strokeWidth={1.9} />
          </span>
          <div className="entertainment-card-copy">
            <div className="entertainment-card-title"><h2>{name}</h2>{live && <span className="entertainment-live">LIVE</span>}</div>
            <p>{description}</p>
          </div>
          <ChevronRight className="entertainment-card-chevron" aria-hidden="true" size={20} />
        </Link>
      ))}
    </div>
  </section>;
}
