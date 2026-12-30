import { createFileRoute } from '@tanstack/react-router';
import { SectionInformationPage, sectionInformationHead } from '@/components/section-information';

export const Route = createFileRoute('/tube/copyright')({
  staticData: { sitemap: true },
  head: () => sectionInformationHead('tube', 'copyright'),
  component: () => <SectionInformationPage section="tube" kind="copyright" />,
});
