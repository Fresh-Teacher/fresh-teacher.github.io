import { createFileRoute } from '@tanstack/react-router';
import { SectionInformationPage, sectionInformationHead } from '@/components/section-information';

export const Route = createFileRoute('/tv/privacy')({
  staticData: { sitemap: true },
  head: () => sectionInformationHead('tv', 'privacy'),
  component: () => <SectionInformationPage section="tv" kind="privacy" />,
});
