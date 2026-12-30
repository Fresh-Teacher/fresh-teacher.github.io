import { createFileRoute } from '@tanstack/react-router';
import { SectionInformationPage, sectionInformationHead } from '@/components/section-information';

export const Route = createFileRoute('/games/copyright')({
  staticData: { sitemap: true },
  head: () => sectionInformationHead('games', 'copyright'),
  component: () => <SectionInformationPage section="games" kind="copyright" />,
});
