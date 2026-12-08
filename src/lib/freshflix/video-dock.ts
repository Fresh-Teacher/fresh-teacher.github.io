import { useSyncExternalStore } from "react";
import type { LiveTvChannel } from "./live-tv";

// Video that keeps playing in a floating mini player after the viewer leaves its page.
export type DockItem =
  | { kind: "movie"; src: string; title: string; youtube: boolean; time: number; href: string; path: string }
  | { kind: "live"; channel: LiveTvChannel; href: string; path: string };

let item: DockItem | null = null;
const listeners = new Set<() => void>();
const emit = () => { for (const l of listeners) l(); };

export const openDock = (next: DockItem) => { item = next; emit(); };
export const closeDock = () => { if (item) { item = null; emit(); } };
export const peekDock = () => item;
export const updateDockTime = (time: number) => { if (item?.kind === "movie") item = { ...item, time }; };
/** Returns the saved position for a movie returning to its page, then closes the mini player. */
export const takeDockTime = (src: string): number | undefined => {
  if (item?.kind !== "movie" || item.src !== src) return undefined;
  const time = item.time;
  closeDock();
  return time;
};
/** Called when a full-size player unmounts: dock it only when the viewer navigated away mid-playback. */
export const dockOnLeave = (startPath: string, playing: boolean, build: (href: string, path: string) => DockItem) => {
  if (typeof window === "undefined" || !playing) return;
  if (window.location.pathname === startPath) return;
  openDock(build(startHref.get(startPath) ?? startPath, startPath));
};
const startHref = new Map<string, string>();
export const rememberHref = () => {
  const path = window.location.pathname;
  startHref.set(path, path + window.location.search);
  return path;
};

export const useDockItem = () => useSyncExternalStore(
  (l) => { listeners.add(l); return () => { listeners.delete(l); }; },
  () => item,
  () => null,
);
