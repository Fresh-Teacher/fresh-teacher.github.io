import { useLayoutEffect } from "react";
import { useIsolateFromLibraryStyles } from "@/lib/isolate-library-styles";
import { createFileRoute, Outlet, useRouterState } from "@tanstack/react-router";
import { Navbar } from "@/components/freshflix/Navbar";
import { ScrollToTop } from "@/components/freshflix/ScrollToTop";
import { ThemeProvider } from "@/components/freshflix/ThemeProvider";
import { SiteFooter } from "@/components/site-footer";
import { ADSENSE_BOOTSTRAP } from "@/lib/freshflix/adsense";

export const Route = createFileRoute("/freshflix")({
  staticData: { sitemap: false },
  head: () => ({
    scripts: [{ children: ADSENSE_BOOTSTRAP }],
    meta: [
      { name: "theme-color", content: "#171719" },
      { name: "application-name", content: "Fresh TV" },
      { name: "apple-mobile-web-app-title", content: "Fresh TV" },
      { name: "author", content: "Fresh TV" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "preconnect", href: "https://image.tmdb.org" },
      { rel: "stylesheet", media: "print", href: "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,800&family=Manrope:wght@400;500;600;700&display=swap" },
    ],
  }),
  component: FreshflixLayout,
});

function FreshflixLayout() {
  useIsolateFromLibraryStyles();
  useLayoutEffect(() => {
    const fontSheet = document.querySelector<HTMLLinkElement>('link[href^="https://fonts.googleapis.com/css2?family=Bricolage"]');
    if (!fontSheet) return;
    // Applying only after download keeps the external stylesheet out of the paint-critical path.
    const apply = () => { fontSheet.media = "all"; };
    if (fontSheet.sheet) apply();
    else fontSheet.addEventListener("load", apply, { once: true });
    return () => fontSheet.removeEventListener("load", apply);
  }, []);
  return (
    <ThemeProvider>
      <RouteProgress />
      <Navbar />
      <main>
        <Outlet />
      </main>
      <SiteFooter
        owner="Fresh TV. All rights reserved."
        quickLinks={[{ to: "/freshflix", label: "Home" }, { to: "/freshflix/about", label: "About Us" }, { to: "/freshflix/disclaimer", label: "Disclaimer" }]}
        legalLinks={[{ to: "/freshflix/terms", label: "Terms of Service" }, { to: "/freshflix/privacy", label: "Privacy Policy" }, { to: "/freshflix/dmca", label: "DMCA / Copyright" }]}
      />
      <ScrollToTop />
    </ThemeProvider>
  );
}

function RouteProgress() {
  const loading = useRouterState({ select: (s) => s.isLoading });
  return loading ? <div className="ff-route-progress" role="progressbar" aria-label="Loading page" /> : null;
}
