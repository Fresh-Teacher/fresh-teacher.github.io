import { createFileRoute, Link } from '@tanstack/react-router';
import { musicHead } from '@/lib/music/catalog';
import { InfoPage } from '@/components/music/InfoPage';
import { sectionDetails } from '@/components/section-information';
import { InformationBody, informationSections } from '@/components/legal-content';

export const Route = createFileRoute('/music/terms')({
  staticData: { sitemap: true },
  head: () => musicHead('Terms of Service', 'Detailed information about Fresh Music, responsible listening, content rights and privacy.', undefined, '/terms'),
  component: Page,
});

function Page() {
  const { name, content, introduction, availability } = sectionDetails.music;
  return <InfoPage eyebrow="Fresh Music information" title="Terms of Service" introduction={introduction}>
    <InformationBody sections={informationSections(name, content, introduction, availability, 'terms')} privacy={false} />
    <p><Link to="/music/copyright" className="info-link">Copyright and content requests</Link></p>
  </InfoPage>;
}
