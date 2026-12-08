import { createFileRoute, Outlet } from '@tanstack/react-router';
import { AppShell } from '@/components/music/AppShell';
import { CatalogError, MissingMusic } from '@/components/music/CatalogUI';
import { useIsolateFromLibraryStyles } from '@/lib/isolate-library-styles';

export const Route = createFileRoute('/radio')({
  staticData: { sitemap: false },
  head: () => ({
    meta: [{ property: 'og:site_name', content: 'Fresh Radio' }],
    links: [{ rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800&display=swap' }],
  }),
  component: RadioLayout,
  errorComponent: CatalogError,
  notFoundComponent: MissingMusic,
});

function RadioLayout() {
  useIsolateFromLibraryStyles();
  // The player lives in __root so audio keeps playing across Library, TV and Radio.
  return <AppShell><Outlet /></AppShell>;
}
