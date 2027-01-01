import { createFileRoute, Link, Outlet, useRouter, type ErrorComponentProps } from '@tanstack/react-router';
import { SiteHeader, SiteFooter } from '@/components/jobs/site-shell';
import { useIsolateFromLibraryStyles } from '@/lib/isolate-library-styles';

export const Route = createFileRoute('/jobs')({staticData: { sitemap: false },
  head: () => ({ links: [{ rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;450;500;550;600;650;700&family=Libre+Baskerville:ital,wght@0,400;0,700;1,400&display=swap' }] }),
  component: JobsLayout,
  errorComponent: JobsError,
  notFoundComponent: () => <main className="container detail-not-found"><h1>Job page not found</h1><Link to="/jobs">Fresh Jobs home</Link></main>,
});
function JobsLayout() {
  useIsolateFromLibraryStyles();
  return <div className="jobs-section"><SiteHeader /><main id="jobs-main"><Outlet /></main><SiteFooter /></div>;
}
function JobsError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return <main className="container detail-not-found"><h1>The job archive could not be loaded</h1><button onClick={() => { void router.invalidate(); reset(); }}>Try again</button><Link to="/jobs">Fresh Jobs home</Link></main>;
}
