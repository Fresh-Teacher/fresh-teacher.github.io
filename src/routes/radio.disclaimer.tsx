import { createFileRoute } from '@tanstack/react-router';
import { SectionInformationPage, sectionInformationHead } from '@/components/section-information';

export const Route = createFileRoute('/radio/disclaimer')({
  staticData: { sitemap: true },
  head: () => sectionInformationHead('radio', 'disclaimer'),
  component: () => <SectionInformationPage section="radio" kind="disclaimer" />,
});
