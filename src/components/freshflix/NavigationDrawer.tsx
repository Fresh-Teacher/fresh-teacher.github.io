import { useEffect, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { ChevronRight, Download, Film, Home, Menu, RadioTower, Search, Tv } from "lucide-react";
import { Button } from "@/components/freshflix/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/freshflix/ui/sheet";
import { getNavigationCategories } from "@/lib/freshflix/navigation";
import type { CategoryDef } from "@/lib/freshflix/categories";
import { Wordmark } from "./Wordmark";
import { InstallAppButton } from "@/components/install-dialog";

const categories = getNavigationCategories();
const linkClass = "flex min-h-11 w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
const activeProps = { className: "bg-primary/10 text-primary", "aria-current": "page" as const };

export function NavigationDrawer() {
  const [open, setOpen] = useState(false);
  const href = useRouterState({ select: (state) => state.location.href });
  useEffect(() => { setOpen(false); }, [href]);
  const close = () => setOpen(false);

  // Swipe right from the left edge opens the drawer; swipe left closes it.
  useEffect(() => {
    let startX = 0, startY = 0, tracking = false;
    const onStart = (e: TouchEvent) => {
      const t = e.touches[0];
      if (!t || e.touches.length > 1) return;
      startX = t.clientX; startY = t.clientY;
      tracking = open || startX <= 24;
    };
    const onEnd = (e: TouchEvent) => {
      if (!tracking) return;
      tracking = false;
      const t = e.changedTouches[0];
      if (!t) return;
      const dx = t.clientX - startX, dy = t.clientY - startY;
      if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      if (!open && dx > 0) setOpen(true);
      else if (open && dx < 0) setOpen(false);
    };
    window.addEventListener("touchstart", onStart, { passive: true });
    window.addEventListener("touchend", onEnd, { passive: true });
    return () => {
      window.removeEventListener("touchstart", onStart);
      window.removeEventListener("touchend", onEnd);
    };
  }, [open]);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="h-11 w-11 shrink-0 text-foreground" aria-label="Open navigation" title="Open navigation">
          <Menu className="h-5 w-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" aria-describedby={undefined} className="flex w-[min(320px,calc(100vw-32px))] flex-col gap-0 p-0 text-foreground motion-reduce:animate-none motion-reduce:transition-none [&>button]:right-3 [&>button]:top-3 [&>button]:flex [&>button]:h-11 [&>button]:w-11 [&>button]:items-center [&>button]:justify-center">
        <div className="flex h-16 shrink-0 items-center border-b border-border px-5 pr-16">
          <SheetTitle><Wordmark /><span className="sr-only">Navigation</span></SheetTitle>
        </div>
        <nav aria-label="Quick access" className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-8 pt-3">
          <Link to="/freshflix" onClick={close} className={linkClass} activeOptions={{ exact: true }} activeProps={activeProps}><Home className="h-4 w-4 text-muted-foreground" />Home</Link>
          <Link to="/freshflix/search" search={{ q: "" }} onClick={close} className={linkClass} activeProps={activeProps}><Search className="h-4 w-4 text-muted-foreground" />Search</Link>
          <Link to="/freshflix/series" onClick={close} className={linkClass} activeProps={activeProps}><Tv className="h-4 w-4 text-muted-foreground" />Luganda Series</Link>
          <Link to="/freshflix/live" preload={false} onClick={close} className={linkClass} activeProps={activeProps}><RadioTower className="h-4 w-4 text-muted-foreground" /><span className="flex-1">Live TV</span><span className="live-tv-nav-dot" aria-hidden="true" /></Link>
          <InstallAppButton app="freshflix" className={`${linkClass} w-full text-left`} onOpen={close}><Download className="h-4 w-4 text-muted-foreground" />Install App</InstallAppButton>
          <div className="mt-4 border-t border-border pt-5">
            <h2 className="px-3 font-display text-xl">Categories</h2>
            <div className="mt-3">{categories.translated.map((category) => <CategoryLink key={category.slug} category={category} label="All Translated Movies" onSelect={close} />)}</div>
            <div className="mt-1">{categories.nonTranslated.map((category) => <CategoryLink key={category.slug} category={category} onSelect={close} />)}</div>
            <section aria-labelledby="drawer-vjs" className="mt-5">
              <h3 id="drawer-vjs" className="mb-2 px-3 text-xs font-semibold uppercase text-muted-foreground">Translators (VJs)</h3>
              {categories.vjs.map((category) => <CategoryLink key={category.slug} category={category} onSelect={close} />)}
            </section>
            <section aria-labelledby="drawer-genres" className="mt-5 border-t border-border pt-5">
              <h3 id="drawer-genres" className="mb-2 px-3 text-xs font-semibold uppercase text-muted-foreground">Genres (Translated)</h3>
              {categories.genres.map((category) => <CategoryLink key={category.slug} category={category} label={category.title.replace(/^Translated /, "")} onSelect={close} />)}
            </section>
          </div>
        </nav>
      </SheetContent>
    </Sheet>
  );
}

function CategoryLink({ category, label, onSelect }: { category: CategoryDef; label?: string; onSelect: () => void }) {
  return (
    <Link to="/freshflix/category/$slug" params={{ slug: category.slug }} preload={false} onClick={onSelect} className={linkClass} activeProps={activeProps} activeOptions={{ exact: true }}>
      {category.group === "luganda" && <Film className="h-4 w-4 shrink-0 text-primary" />}
      <span className="min-w-0 flex-1 break-words">{label ?? category.title}</span>
      <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
    </Link>
  );
}