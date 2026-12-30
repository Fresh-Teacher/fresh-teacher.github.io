import { createFileRoute } from '@tanstack/react-router';
import { SectionInformationPage, sectionInformationHead } from '@/components/section-information';

export const Route = createFileRoute('/tv/terms')({
  staticData: { sitemap: true },
  head: () => sectionInformationHead('tv', 'terms'),
  component: () => <SectionInformationPage section="tv" kind="terms" />,
});
