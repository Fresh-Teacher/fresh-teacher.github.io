import { useLayoutEffect } from "react";

// Library pages leave their own captured stylesheets in <head> after client-side
// navigation; switch them off while Television or Radio is open so they cannot restyle it.
function isLibraryOnlySheet(href: string) {
  if (/^https?:/.test(href)) return false;
  const file = (href.split("?")[0] ?? "").split("/").pop() ?? "";
  return !file.startsWith("styles");
}

export function useIsolateFromLibraryStyles() {
  useLayoutEffect(() => {
    const muted = new Map<HTMLLinkElement, string | null>();
    const scan = () => {
      document.head.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]').forEach((link) => {
        if (link.media === "not all" || !isLibraryOnlySheet(link.getAttribute("href") ?? "")) return;
        if (!muted.has(link)) muted.set(link, link.getAttribute("media"));
        link.media = "not all";
      });
    };
    scan();
    const observer = new MutationObserver(scan);
    observer.observe(document.head, { childList: true, subtree: true, attributes: true, attributeFilter: ["media"] });
    return () => {
      observer.disconnect();
      muted.forEach((media, link) => {
        if (media === null) link.removeAttribute("media");
        else link.media = media;
      });
    };
  }, []);
}

