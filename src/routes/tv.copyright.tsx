import { createFileRoute } from '@tanstack/react-router';
import { SectionInformationPage, sectionInformationHead } from '@/components/section-information';

export const Route = createFileRoute('/tv/copyright')({
  staticData: { sitemap: true },
  head: () => sectionInformationHead('tv', 'copyright'),
  component: () => <SectionInformationPage section="tv" kind="copyright" />,
});
