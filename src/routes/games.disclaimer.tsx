import { createFileRoute } from '@tanstack/react-router';
import { SectionInformationPage, sectionInformationHead } from '@/components/section-information';

export const Route = createFileRoute('/games/disclaimer')({
  staticData: { sitemap: true },
  head: () => sectionInformationHead('games', 'disclaimer'),
  component: () => <SectionInformationPage section="games" kind="disclaimer" />,
});
