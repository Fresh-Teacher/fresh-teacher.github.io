import { createFileRoute } from '@tanstack/react-router';
import { SectionInformationPage, sectionInformationHead } from '@/components/section-information';

export const Route = createFileRoute('/tv/about')({
  staticData: { sitemap: true },
  head: () => sectionInformationHead('tv', 'about'),
  component: () => <SectionInformationPage section="tv" kind="about" />,
});
