import { createFileRoute } from '@tanstack/react-router';
import { SectionInformationPage } from '@/components/section-information';
import { infoHead } from '@/components/info-page';

export const Route = createFileRoute('/terms')({
  staticData: { sitemap: true },
  head: () => infoHead('/terms', 'Terms of Service', "Detailed information about Fresh Teacher's Library, resource use, visitor responsibilities and privacy."),
  component: () => <SectionInformationPage section="library" kind="terms" />,
});
