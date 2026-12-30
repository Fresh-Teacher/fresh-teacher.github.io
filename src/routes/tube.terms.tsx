import { createFileRoute } from '@tanstack/react-router';
import { SectionInformationPage, sectionInformationHead } from '@/components/section-information';

export const Route = createFileRoute('/tube/terms')({
  staticData: { sitemap: true },
  head: () => sectionInformationHead('tube', 'terms'),
  component: () => <SectionInformationPage section="tube" kind="terms" />,
});
