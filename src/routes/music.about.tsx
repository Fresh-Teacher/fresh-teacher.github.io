import { createFileRoute, Link } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { musicHead } from '@/lib/music/catalog';
import { InfoPage } from '@/components/music/InfoPage';
import { sectionDetails } from '@/components/section-information';
import { InformationBody, informationSections } from '@/components/legal-content';

export const Route = createFileRoute('/music/about')({
  staticData: { sitemap: true },
  head: () => musicHead('About Us — Fresh Music', 'Detailed information about Fresh Music, responsible listening, content rights and privacy.', undefined, '/about'),
  component: Page,
});

function Page() {
  const { name, content, introduction, availability } = sectionDetails.music;
  return <InfoPage eyebrow="Fresh Music information" title="About Us — Fresh Music" introduction={introduction}>
    <InformationBody sections={informationSections(name, content, introduction, availability, 'about')} privacy={false} />
    <div className="info-actions"><Button asChild><Link to="/music/artists" search={{ letter: 'All', q: '', page: 1 }}>Browse artists</Link></Button><Button asChild variant="outline"><Link to="/music">Discover music</Link></Button></div>
  </InfoPage>;
}
