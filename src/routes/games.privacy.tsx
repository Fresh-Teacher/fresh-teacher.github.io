import { createFileRoute } from '@tanstack/react-router';
import { SectionInformationPage, sectionInformationHead } from '@/components/section-information';

export const Route = createFileRoute('/games/privacy')({
  staticData: { sitemap: true },
  head: () => sectionInformationHead('games', 'privacy'),
  component: () => <SectionInformationPage section="games" kind="privacy" />,
});
