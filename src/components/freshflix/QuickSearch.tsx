import { useEffect } from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { Button } from "@/components/freshflix/ui/button";
import { SearchShortcut } from '@/components/navigation/search-shortcut';

/** All entry points share the dedicated search page; no parallel popup search. */
export function QuickSearch() {
  const navigate = useNavigate();
  const onSearchPage = useRouterState({ select: (state) => state.location.pathname === "/freshflix/search" });

  const openSearch = () => {
    if (onSearchPage) {
      document.querySelector<HTMLInputElement>('input[aria-label="Search Fresh TV movies, series, live TV and VJs"]')?.focus();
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
      aria-label="Search Fresh TV"
      aria-keyshortcuts="Meta+K Control+K /"
      className="library-icon-control library-search-control"
      onClick={openSearch}
    >
      <Search aria-hidden="true" />
      <SearchShortcut />
    </Button>
  );
}
