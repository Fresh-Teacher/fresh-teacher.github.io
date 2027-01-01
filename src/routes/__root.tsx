import { cloudflareAssetUrl } from '@/lib/cloudflare-media';
import { CATALOG_REPO_RAW } from '@/lib/remote-catalog';
import { useMatches as useImportedMatches } from "@tanstack/react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, useLayoutEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { NotFoundPage } from '@/components/not-found-page';
import { LibraryShell } from '@/components/library-shell';
import { WhatsAppChat } from '@/components/whatsapp-chat';
import { FloatingLibraryInstallButton } from '@/components/install-dialog';
import { Toaster } from '@/components/ui/sonner';
import { VisitorNotices } from '@/components/visitor-notices';
import { earlyTapQueueScript } from '@/lib/early-tap-queue';
import appIcon from '@/assets/icon-192.png.asset.json';
import appleIcon from '@/assets/apple-touch-icon.png.asset.json';
import { AdSenseHead } from '@/components/adsense-head';
import { themeBootstrap, syncSectionTheme } from '@/lib/theme';
import { RouteProgressBar } from '@/components/route-progress-bar';
import { AppBottomNav, appSection } from '@/components/app-bottom-nav';
import { useLocation } from '@tanstack/react-router';
import { appIdentity } from '@/lib/pwa-identity';
import { MusicPlayerProvider, GlobalMusicPlayer } from '@/components/music/MusicPlayerProvider';
import { FloatingVideoDock } from '@/components/freshflix/FloatingVideoDock';
import { SeasonalOverlay } from '@/components/christmas-overlay';
import { ScrollToTop } from '@/components/freshflix/ScrollToTop';
import { LibraryDoorAudio } from '@/components/library-door-audio';
import { startTrafficCounter } from '@/studio/traffic-counter';

function NotFoundComponent() {
  return <NotFoundPage />;
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Fresh Teacher's Library" },
      { name: "description", content: "Free lesson notes and past papers in Fresh Teacher’s Library, plus the Bookshop and Entertainment sections." },
      { name: "author", content: "Fresh Teacher" },
      { property: "og:title", content: "Fresh Teacher's Library" },
      { property: "og:description", content: "Free lesson notes and past papers in Fresh Teacher’s Library, plus the Bookshop and Entertainment sections." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "theme-color", content: "#1b2437" },
      { name: "application-name", content: "Fresh App" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "default" },
      { name: "apple-mobile-web-app-title", content: "Fresh App" },
      { name: "mobile-web-app-capable", content: "yes" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },

    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

declare module "@tanstack/react-router" {
  interface StaticDataRouteOption {
    importedDocument?: {
      html?: import("react").HTMLAttributes<HTMLHtmlElement> & Record<`data-${string}`, string>;
      body?: import("react").HTMLAttributes<HTMLBodyElement> & Record<`data-${string}`, string>;
    };
  }
}

// After a new deploy, old hashed chunks disappear; reload once (per 30s) to fetch the fresh build.
const staleChunkReloadScript = `(function(){var K='ft-chunk-reload';function r(){try{var t=+sessionStorage.getItem(K)||0;if(Date.now()-t<30000)return;sessionStorage.setItem(K,String(Date.now()));}catch(e){}location.reload();}window.addEventListener('vite:preloadError',function(e){e.preventDefault();r();});window.addEventListener('unhandledrejection',function(e){var m=String(e.reason&&e.reason.message||e.reason||'');if(/Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i.test(m))r();});})();`;

const isStudioPath = (pathname: string) => pathname === '/studio' || pathname.startsWith('/studio/');

function RootShell({ children }: { children: ReactNode }) {
  const importedDocument = useImportedMatches({ select: matches => matches.at(-1)?.staticData.importedDocument });
  const pathname = useLocation({ select: location => location.pathname });
  const section = useLocation({ select: location => appSection(location.pathname) });
  const entertainment = section === 'television' || section === 'tv' || section === 'tube';
  useLayoutEffect(() => { syncSectionTheme(section); }, [section]);
  return (
    <html lang="en" suppressHydrationWarning {...importedDocument?.html} data-app={entertainment ? 'freshflix' : section}>
      <head>
        <style href="site-import-inline" precedence="imported-inline">{"@layer imported-inline;"}</style>
        <script dangerouslySetInnerHTML={{ __html: themeBootstrap }} />
        <script dangerouslySetInnerHTML={{ __html: earlyTapQueueScript }} />
        <script dangerouslySetInnerHTML={{ __html: staleChunkReloadScript }} />
        <AdSenseHead pathname={pathname} />
        <HeadContent />
        {/* One app for the whole site: same manifest and laptop icon in every section. */}
        <link rel="manifest" href={appIdentity.manifest} />
        {/* Imported Library pages still use these icons; Radio and Fresh TV do not. */}
        {section === 'library' && !isStudioPath(pathname) && pathname.replace(/\/$/, '') !== '/entertainment' && <>
          <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css" />
          <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/v4-shims.min.css" />
        </>}
        <link rel="icon" href={`${CATALOG_REPO_RAW}/public/favicon.ico`} sizes="16x16 32x32 48x48" />
        <link rel="icon" href={`${CATALOG_REPO_RAW}/public/favicon-48x48.png`} type="image/png" sizes="48x48" />
        <link rel="icon" href={`${CATALOG_REPO_RAW}/public/favicon-96x96.png`} type="image/png" sizes="96x96" />
        <link rel="icon" href={cloudflareAssetUrl(appIcon.url)} type="image/png" sizes="192x192" />
        <link rel="apple-touch-icon" href={cloudflareAssetUrl(appleIcon.url)} sizes="180x180" />
      </head>
      <body {...importedDocument?.body}>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

let countView: (() => void) | undefined;

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const pathname = useLocation({ select: location => location.pathname });
  useEffect(() => { countView = startTrafficCounter() ?? countView; countView?.(); }, [pathname]);
  const studio = isStudioPath(pathname);
  const hub = useLocation({ select: location => location.pathname.replace(/\/$/, '') === '/entertainment' });
  const section = useLocation({ select: location => appSection(location.pathname) });
  const entertainment = section === 'television' || section === 'tv' || section === 'tube';
  useLayoutEffect(() => { syncSectionTheme(section); }, [section]);

  // The management Studio has its own screens: no visitor menus, sounds, chat or adverts.
  if (studio) return <QueryClientProvider client={queryClient}><Outlet /></QueryClientProvider>;

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <MusicPlayerProvider>
      <LibraryDoorAudio />
      {section === 'library' ? <LibraryShell lightweight={hub}><Outlet /></LibraryShell> : <Outlet />}
      <GlobalMusicPlayer />
      <FloatingVideoDock />
      <WhatsAppChat />
      {(section === 'library' || section === 'bookshop' || section === 'jobs') && <ScrollToTop />}
      {(section === 'library' || section === 'bookshop' || section === 'jobs') && !hub && <FloatingLibraryInstallButton />}
      <RouteProgressBar />
      <AppBottomNav />
      <VisitorNotices app={entertainment ? 'freshflix' : 'library'} />
      <Toaster />
      {!hub && <SeasonalOverlay />}
      </MusicPlayerProvider>
    </QueryClientProvider>
  );
}
