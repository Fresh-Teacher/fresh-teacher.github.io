import { createFileRoute } from '@tanstack/react-router';
import { SectionInformationPage, sectionInformationHead } from '@/components/section-information';

export const Route = createFileRoute('/games/about')({
  staticData: { sitemap: true },
  head: () => sectionInformationHead('games', 'about'),
  component: () => <SectionInformationPage section="games" kind="about" />,
});
