import { createFileRoute } from '@tanstack/react-router';
import { SectionInformationPage, sectionInformationHead } from '@/components/section-information';

export const Route = createFileRoute('/tube/disclaimer')({
  staticData: { sitemap: true },
  head: () => sectionInformationHead('tube', 'disclaimer'),
  component: () => <SectionInformationPage section="tube" kind="disclaimer" />,
});
