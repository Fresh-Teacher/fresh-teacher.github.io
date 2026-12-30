import { createFileRoute } from '@tanstack/react-router';
import { SectionInformationPage } from '@/components/section-information';
import { infoHead } from '@/components/info-page';

export const Route = createFileRoute('/privacy')({
  staticData: { sitemap: true },
  head: () => infoHead('/privacy', 'Privacy Policy', "Detailed information about Fresh Teacher's Library, resource use, visitor responsibilities and privacy."),
  component: () => <SectionInformationPage section="library" kind="privacy" />,
});
