import { createFileRoute } from '@tanstack/react-router';
import { SectionInformationPage, sectionInformationHead } from '@/components/section-information';

export const Route = createFileRoute('/radio/about')({
  staticData: { sitemap: true },
  head: () => sectionInformationHead('radio', 'about'),
  component: () => <SectionInformationPage section="radio" kind="about" />,
});
