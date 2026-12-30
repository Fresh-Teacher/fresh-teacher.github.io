import { Link } from "@tanstack/react-router";
import { ThemeToggle } from "./ThemeToggle";
import { NavigationDrawer } from "./NavigationDrawer";
import { WoodenTopBar } from '@/components/navigation/wooden-top-bar';
import { BrandSlogan } from "@/components/shared/brand-slogan";
import { QuickSearch } from "./QuickSearch";

export function Navbar() {
  return (
    <WoodenTopBar fixed menu={<NavigationDrawer />}
      brand={<Link to="/freshflix" aria-label="FreshFlix home" className="library-brand"><span>FRESHFLIX</span><BrandSlogan className="library-brand-caption" /></Link>}
      actions={<><QuickSearch /><ThemeToggle /></>} />
  );
}
