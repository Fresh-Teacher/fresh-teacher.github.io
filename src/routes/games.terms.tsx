import { createFileRoute } from '@tanstack/react-router';
import { SectionInformationPage, sectionInformationHead } from '@/components/section-information';

export const Route = createFileRoute('/games/terms')({
  staticData: { sitemap: true },
  head: () => sectionInformationHead('games', 'terms'),
  component: () => <SectionInformationPage section="games" kind="terms" />,
});
