import { createFileRoute, redirect } from '@tanstack/react-router';
import { LOGO_URL, pageMeta } from '@/lib/site';
export const Route = createFileRoute('/')({
  staticData: { sitemap: false },
  beforeLoad: () => { throw redirect({ to: '/library', replace: true }); },
  head: () => pageMeta({ path: '/', title: "Fresh Teacher's Library", description: 'Free lesson notes, past papers and schemes of work for Ugandan schools, from Baby Class to Senior Six.', image: LOGO_URL }),
});
