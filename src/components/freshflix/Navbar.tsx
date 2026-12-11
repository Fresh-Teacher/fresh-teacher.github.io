import { Link } from "@tanstack/react-router";
import { RadioTower } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";
import { NavigationDrawer } from "./NavigationDrawer";
import { Wordmark } from "./Wordmark";
import { BrandSlogan } from "@/components/shared/brand-slogan";
import { QuickSearch } from "./QuickSearch";

export function Navbar() {
  return (
    <header className="glass-bar fixed inset-x-0 top-0 z-50">
      <nav className="relative mx-auto flex h-16 items-center gap-2 px-5 sm:gap-4 sm:px-10">
        <div className="flex min-w-0 shrink-0 items-center gap-2 sm:gap-3">
          <NavigationDrawer />
          <Link to="/freshflix" aria-label="Fresh TV home" className="flex min-w-0 items-center"><span className="ff-brand"><Wordmark /><BrandSlogan className="ff-brand-slogan" /></span></Link>
        </div>
        <Link to="/freshflix/live" preload={false} className="live-tv-nav-link hidden lg:inline-flex" activeProps={{ "aria-current": "page" }}>
          <RadioTower aria-hidden="true" />Live TV<span className="live-tv-nav-dot" aria-hidden="true" />
        </Link>
        <QuickSearch />
        <ThemeToggle />
      </nav>
    </header>
  );
}
