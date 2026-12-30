import { createFileRoute } from '@tanstack/react-router';
import { SectionInformationPage, sectionInformationHead } from '@/components/section-information';

export const Route = createFileRoute('/tube/about')({
  staticData: { sitemap: true },
  head: () => sectionInformationHead('tube', 'about'),
  component: () => <SectionInformationPage section="tube" kind="about" />,
});
