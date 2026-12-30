import { createFileRoute } from '@tanstack/react-router';
import { SectionInformationPage, sectionInformationHead } from '@/components/section-information';

export const Route = createFileRoute('/tube/privacy')({
  staticData: { sitemap: true },
  head: () => sectionInformationHead('tube', 'privacy'),
  component: () => <SectionInformationPage section="tube" kind="privacy" />,
});
