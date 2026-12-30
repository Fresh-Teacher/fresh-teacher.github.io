import { createFileRoute } from '@tanstack/react-router';
import { musicHead } from '@/lib/music/catalog';
import { InfoPage } from '@/components/music/InfoPage';
import { sectionDetails } from '@/components/section-information';
import { InformationBody, informationSections } from '@/components/legal-content';

export const Route = createFileRoute('/music/privacy')({
  staticData: { sitemap: true },
  head: () => musicHead('Privacy Policy', 'Detailed information about Fresh Music, responsible listening, content rights and privacy.', undefined, '/privacy'),
  component: Page,
});

function Page() {
  const { name, content, introduction, availability } = sectionDetails.music;
  return <InfoPage eyebrow="Fresh Music information" title="Privacy Policy" introduction={introduction}>
    <InformationBody sections={informationSections(name, content, introduction, availability, 'privacy')} privacy={true} />
  </InfoPage>;
}
