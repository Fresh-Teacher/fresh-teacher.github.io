import { createFileRoute } from '@tanstack/react-router';
import { SectionInformationPage, sectionInformationHead } from '@/components/section-information';

export const Route = createFileRoute('/radio/terms')({
  staticData: { sitemap: true },
  head: () => sectionInformationHead('radio', 'terms'),
  component: () => <SectionInformationPage section="radio" kind="terms" />,
});
