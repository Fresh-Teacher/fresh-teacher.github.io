import { useEffect } from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { Button } from "@/components/freshflix/ui/button";

/** All entry points share the dedicated search page; no parallel popup search. */
export function QuickSearch() {
  const navigate = useNavigate();
  const onSearchPage = useRouterState({ select: (state) => state.location.pathname === "/freshflix/search" });

  const openSearch = () => {
    if (onSearchPage) {
      document.querySelector<HTMLInputElement>('input[aria-label="Search FreshFlix movies, series and VJs"]')?.focus();
      return;
    }
    void navigate({ to: "/freshflix/search", search: { q: "" } });
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing = target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
      const shortcut = (event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === "k";
      if (!shortcut && (event.key !== "/" || typing || event.metaKey || event.ctrlKey || event.altKey)) return;
      event.preventDefault();
      openSearch();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [navigate, onSearchPage]);

  return (
    <Button
      type="button"
      variant="ghost"
      aria-label="Search FreshFlix"
      aria-keyshortcuts="Meta+K Control+K /"
      className="ml-auto h-11 w-11 shrink-0 sm:mx-auto sm:h-12 sm:w-full sm:max-w-xl sm:flex-1 sm:justify-start sm:gap-3 sm:rounded-full sm:border sm:border-border sm:bg-background sm:px-4"
      onClick={openSearch}
    >
      <Search aria-hidden="true" className="h-5 w-5 shrink-0 text-muted-foreground" />
      <span className="hidden text-sm text-muted-foreground sm:block">Movies, series, VJs…</span>
    </Button>
  );
}
