import { Link } from "@tanstack/react-router";
import { ThemeToggle } from "./ThemeToggle";
import { NavigationDrawer } from "./NavigationDrawer";
import { Wordmark } from "./Wordmark";
import { QuickSearch } from "./QuickSearch";

export function Navbar() {
  return (
    <header className="glass-bar fixed inset-x-0 top-0 z-50">
      <nav className="relative mx-auto flex h-16 items-center gap-2 px-5 sm:gap-4 sm:px-10">
        <div className="flex min-w-0 shrink-0 items-center gap-2 sm:gap-3">
          <NavigationDrawer />
          <Link to="/freshflix" aria-label="FRESHFLIX home" className="flex min-w-0 items-center"><Wordmark /></Link>
        </div>
        <QuickSearch />
        <ThemeToggle />
      </nav>
    </header>
  );
}
