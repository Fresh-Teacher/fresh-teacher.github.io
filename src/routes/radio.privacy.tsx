import { createFileRoute } from '@tanstack/react-router';
import { SectionInformationPage, sectionInformationHead } from '@/components/section-information';

export const Route = createFileRoute('/radio/privacy')({
  staticData: { sitemap: true },
  head: () => sectionInformationHead('radio', 'privacy'),
  component: () => <SectionInformationPage section="radio" kind="privacy" />,
});
