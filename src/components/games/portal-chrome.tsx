import { PageAd } from '@/components/page-ad';
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useHydrated, useLocation, useNavigate, useSearch } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Baby, Bot, Box, Car, Compass, Crosshair, Gamepad2, Gem, Globe, Goal, Heart, Joystick, MousePointerClick, PersonStanding, Rocket, Users, Utensils, Gift, History, Home, Menu, Puzzle, Search, Shuffle, Snowflake, Sparkles, Trophy, X, Zap } from "lucide-react";
import { catalogManifestQueryOptions, catalogPageQueryOptions } from "@/lib/games/catalog";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

import { WoodenTopBar } from "@/components/navigation/wooden-top-bar";
import { SearchShortcut, useSearchShortcut } from '@/components/navigation/search-shortcut';
import { BrandSlogan } from "@/components/shared/brand-slogan";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui/button";

const categoryIcons: Record<string, typeof Gamepad2> = {
  puzzle: Puzzle, arcade: Joystick, hypercasual: Sparkles, girls: Heart,
  racing: Car, adventure: Compass, shooting: Crosshair, action: Zap,
  sports: Trophy, clicker: MousePointerClick, boys: Rocket, multiplayer: Users,
  stickman: PersonStanding, "3d": Box, cooking: Utensils, soccer: Goal,
  "baby-hazel": Baby, bejeweled: Gem, "2-player": Gamepad2, io: Globe, ai: Bot,
};

export function PortalChrome({ children }: { children: ReactNode }) {
  const hydrated = useHydrated();
  const navigate = useNavigate();
  const location = useLocation();
  const search = useSearch({ strict: false });
  const query = "q" in search && typeof search.q === "string" ? search.q : "";
  const { data: manifest } = useSuspenseQuery(catalogManifestQueryOptions());
  const { data: firstPage } = useSuspenseQuery(catalogPageQueryOptions("all", 1));
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchInput = useRef<HTMLInputElement>(null);
  const searchTrigger = useRef<HTMLButtonElement>(null);
  useSearchShortcut(() => { setMobileOpen(false); setSearchOpen(true); searchInput.current?.focus(); });
  useEffect(() => { if (searchOpen) searchInput.current?.focus(); }, [searchOpen]);
  const closeSearch = () => { setSearchOpen(false); searchTrigger.current?.focus(); };
  const [theme, setTheme] = useState<"light" | "dark" | null>(null);

  useEffect(() => {
    const stored = window.localStorage.getItem("fresh-games-theme");
    setTheme(stored === "dark" || stored === "light" ? stored : window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  }, []);
  useEffect(() => {
    if (!theme) return;
    document.documentElement.dataset["theme"] = theme;
    window.localStorage.setItem("fresh-games-theme", theme);
  }, [theme]);
  useEffect(() => {
    if (window.localStorage.getItem("fresh-games-sidebar") === "hidden") setSidebarOpen(false);
  }, []);
  useEffect(() => {
    window.localStorage.setItem("fresh-games-sidebar", sidebarOpen ? "visible" : "hidden");
  }, [sidebarOpen]);
  useEffect(() => { setMobileOpen(false); }, [location.pathname]);

  const randomGame = () => {
    const choices = firstPage?.items ?? [];
    const game = choices[Math.floor(Math.random() * choices.length)];
    if (game) void navigate({ to: "/games/game/$slug", params: { slug: game.slug } });
  };
  const navigation = (mobile: boolean) => <nav aria-label={mobile ? "Mobile categories" : "Main navigation"}>
    <Link aria-label="Home" to="/games" className={`portal-nav-link${location.pathname === "/games" ? " is-active" : ""}`}><Home size={24} /><span>Home</span></Link>
    <Link aria-label="History" to="/games/history" className={`portal-nav-link${location.pathname === "/games/history" ? " is-active" : ""}`}><History size={24} /><span>History</span></Link>
    <button type="button" className="portal-nav-link" aria-label="Random" onClick={randomGame}><Shuffle size={24} /><span>Random</span></button>
    <Link aria-label="Christmas" to="/games/tags/christmas" className="portal-nav-link"><Gift size={24} /><span>Christmas</span></Link>
    <Link aria-label="Winter" to="/games/tags/winter" className="portal-nav-link"><Snowflake size={24} /><span>Winter</span></Link>
    <div className="fresh-nav-divider" />
    {manifest.categories.map(category => {
      const Icon = categoryIcons[category.slug] ?? Gamepad2;
      return <Link aria-label={category.name} key={category.slug} to="/games/category/$slug" params={{ slug: category.slug }} search={{ q: "" }} className={`portal-nav-link${location.pathname === `/games/category/${category.slug}` ? " is-active" : ""}`}><Icon size={24} /><span>{category.name}</span><small className="fresh-category-count" aria-label={`${category.count.toLocaleString("en-US")} games`}>{category.count.toLocaleString("en-US")}</small></Link>;
    })}
  </nav>;

  return <div className={`portal-shell fresh-restored${sidebarOpen ? "" : " fresh-rail-hidden"}`}>
    <a className="portal-skip-link" href="#main-content">Skip to games</a>
    <WoodenTopBar menu={<>
      <Button variant="source" size="source" className="library-icon-control fresh-desktop-toggle" aria-label={sidebarOpen ? "Hide menu" : "Show menu"} aria-expanded={sidebarOpen} aria-controls="site-navigation" disabled={!hydrated} onClick={() => setSidebarOpen(value => !value)}><Menu /></Button>
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetTrigger asChild><Button variant="source" size="source" className="library-icon-control fresh-mobile-toggle" aria-label="Open menu" disabled={!hydrated}><Menu /></Button></SheetTrigger>
        <SheetContent side="left" className="fresh-mobile-drawer">
          <SheetTitle className="fresh-drawer-title">Fresh Games</SheetTitle>
          <SheetDescription className="portal-visually-hidden">Browse games and categories</SheetDescription>
          {navigation(true)}
        </SheetContent>
      </Sheet>
    </>} brand={<Link to="/games" className="library-brand" aria-label="Fresh Games home"><span>FRESH GAMES</span><BrandSlogan className="library-brand-caption" /></Link>}
      actions={<>
        <Button ref={searchTrigger} variant="source" size="source" className="library-icon-control library-search-control" aria-label="Search games" aria-keyshortcuts="Control+K Meta+K /" title="Search games (Ctrl K / ⌘ K)" aria-expanded={searchOpen} aria-controls="games-header-search" disabled={!hydrated} onClick={() => setSearchOpen(value => !value)}><Search /><SearchShortcut /></Button>
        <Button variant="source" size="source" className="library-install-control library-theme-control" aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"} title={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"} disabled={!hydrated} onClick={() => setTheme(value => value === "dark" ? "light" : "dark")}><span aria-hidden="true">{theme === "dark" ? '🌚' : '🌞'}</span></Button>
        {searchOpen && <form id="games-header-search" className="games-header-search" role="search" onSubmit={event => event.preventDefault()} onKeyDown={event => { if (event.key === "Escape") closeSearch(); }}>
          <Search size={18} aria-hidden="true" />
          <input ref={searchInput} type="search" aria-label="Search all games" placeholder="Search games" value={query} autoComplete="off" onChange={event => void navigate({ to: "/games", search: event.target.value ? { q: event.target.value } : {}, replace: true, resetScroll: false })} />
          {query && <Button variant="source" size="source" className="library-icon-control" aria-label="Clear search" onClick={() => void navigate({ to: "/games", search: {}, replace: true })}><X /></Button>}
          <Button variant="source" size="source" className="library-icon-control" aria-label="Close search" onClick={closeSearch}><X /></Button>
        </form>}
      </>} />
    <aside id="site-navigation" className="portal-sidebar">{navigation(false)}</aside>
    <div className="fresh-content">
      {children}
      {(location.pathname.startsWith("/games/game/") || location.pathname === "/games/history") && <PageAd placement="document" />}
      <SiteFooter owner="Fresh Games. Game rights belong to their respective owners." quickLinks={[{ to: '/games', label: 'Home' }, { to: '/games/history', label: 'History' }, { to: '/about', label: 'About Us' }, { to: '/disclaimer', label: 'Disclaimer' }]} legalLinks={[{ to: '/terms', label: 'Terms of Service' }, { to: '/privacy', label: 'Privacy Policy' }]} />
    </div>
  </div>;
}
