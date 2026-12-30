import { createFileRoute } from '@tanstack/react-router';
import { SectionInformationPage, sectionInformationHead } from '@/components/section-information';

export const Route = createFileRoute('/tv/disclaimer')({
  staticData: { sitemap: true },
  head: () => sectionInformationHead('tv', 'disclaimer'),
  component: () => <SectionInformationPage section="tv" kind="disclaimer" />,
});
