import { Link } from "@tanstack/react-router";
import { ThemeToggle } from "./ThemeToggle";
import { NavigationDrawer } from "./NavigationDrawer";
import { WoodenTopBar } from '@/components/navigation/wooden-top-bar';
import { BrandSlogan } from "@/components/shared/brand-slogan";
import { QuickSearch } from "./QuickSearch";
import logo from '@/assets/freshflix-logo.png.asset.json';

export function Navbar() {
  return (
    <WoodenTopBar fixed menu={<NavigationDrawer />}
      brand={<Link to="/freshflix" aria-label="FreshFlix home" className="library-brand freshflix-logo-brand"><img src={logo.url} width={715} height={167} alt="FreshFlix" className="freshflix-nav-logo" /><BrandSlogan className="library-brand-caption" /></Link>}
      actions={<><QuickSearch /><ThemeToggle /></>} />
  );
}
