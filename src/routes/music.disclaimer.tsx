import { createFileRoute } from '@tanstack/react-router';
import { SectionInformationPage, sectionInformationHead } from '@/components/section-information';

export const Route = createFileRoute('/music/disclaimer')({
  staticData: { sitemap: true },
  head: () => sectionInformationHead('music', 'disclaimer'),
  component: () => <SectionInformationPage section="music" kind="disclaimer" />,
});
