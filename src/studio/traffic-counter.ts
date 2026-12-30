/** Counts page views, movie plays, failed plays and link clicks for the Studio. No cookies; nothing on the page changes. */
import { isStaticSite } from "@/lib/test-document-proxy";
let started = false;
export function startTrafficCounter() {
  // GitHub Pages has no server to receive visits.
  if (started || typeof window === "undefined" || import.meta.env.DEV || isStaticSite()) return;
  started = true;
  let last = "",
    played = new Set<string>();
  const send = (e: Record<string, string>) => {
    try {
      navigator.sendBeacon?.(
        "/api/public/studio/event",
        JSON.stringify({ ...e, path: location.pathname }),
      );
    } catch {
      /* counting never disturbs the page */
    }
  };
  const movie = () =>
    /^\/(freshflix|tube)\/(movie|tv|lesson)\//.test(location.pathname)
      ? (document.querySelector("h1")?.textContent || document.title).trim().slice(0, 160)
      : "";
  const inStudio = () => /^\/studio(\/|$)/.test(location.pathname);
  const view = () => {
    if (location.pathname === last || inStudio()) return;
    const first = !last;
    last = location.pathname;
    played = new Set();
    send({ type: "view", referrer: first ? document.referrer : "" });
  };
  const count = (type: "play" | "fail") => {
    if (inStudio()) return;
    const m = movie();
    if (m && !played.has(type + m)) {
      played.add(type + m);
      send({ type, movie: m });
    }
  };
  const once = (type: "play" | "fail") => (e: Event) => {
    if (e.target instanceof HTMLVideoElement) count(type);
  };
  // The API's hosted player and YouTube are other websites' pages, so the movie player announces them itself.
  document.addEventListener("fresh:hosted-play", () => count("play"));
  document.addEventListener("fresh:hosted-fail", () => count("fail"));
  // Media events do not bubble, so listen while they travel down (capture).
  document.addEventListener("playing", once("play"), true);
  document.addEventListener("error", once("fail"), true);
  document.addEventListener(
    "click",
    (e) => {
      const a = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!a || inStudio()) return;
      let u: URL;
      try {
        u = new URL(a.href, location.href);
      } catch {
        return;
      }
      if (!/^https?:$/.test(u.protocol)) return;
      const file =
        a.hasAttribute("download") ||
        /download/i.test(u.pathname) ||
        /\.(mp4|mkv|pdf|docx?|zip|mp3|exe)$/i.test(u.pathname);
      if (file || u.host !== location.host)
        send({
          type: file ? "download" : "link",
          movie: movie(),
          target: u.host + (file ? "" : u.pathname.slice(0, 80)),
        });
    },
    true,
  );
  view();
  return view;
}
