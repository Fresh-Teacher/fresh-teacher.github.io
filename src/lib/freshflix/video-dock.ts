import { useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import { getLiveTvChannel, liveTvChannels, type LiveTvChannel } from "./live-tv";
import { stopVideoPresentation } from "./video-pip";

type PlaybackCallbacks = { onError: () => void; onSlowLoadingChange?: (slow: boolean) => void; onChannelChange?: (id: string) => void; overlay?: ReactNode };
export type DockItem = (
  | { kind: "movie"; src: string; title: string; youtube: boolean }
  | { kind: "live"; channel: LiveTvChannel }
) & { href: string; path: string; session: number; slot: HTMLElement | null; callbacks: PlaybackCallbacks };
export type VideoSelection = (
  | { kind: "movie"; src: string; title: string; youtube: boolean }
  | { kind: "live"; channel: LiveTvChannel }
) & PlaybackCallbacks;
let item: DockItem | null = null;
let sequence = 0;
const listeners = new Set<() => void>();
const emit = () => { for (const listener of listeners) listener(); };
export const peekDock = () => item;
export const closeDock = () => { stopVideoPresentation(); item = null; emit(); };
/** A player stopped or failed on its own page is closed rather than left floating there. */
export const closePageDock = (path: string) => { if (item?.path === path) closeDock(); };
/** Root-owned channel selection works even when the guide is no longer mounted. */
export function switchDockChannel(id: string) {
  const channel = getLiveTvChannel(id);
  if (item?.kind !== "live" || !channel || item.channel.id === id) return;
  const href = `/freshflix/live?channel=${encodeURIComponent(id)}`;
  item = { ...item, channel, href, path: "/freshflix/live", slot: null,
    callbacks: { onError: closeDock }, session: ++sequence };
  emit();
}
export function stepDockChannel(direction: number) {
  if (item?.kind !== "live") return;
  const index = liveTvChannels.findIndex(channel => item?.kind === "live" && channel.id === item.channel.id);
  const next = liveTvChannels[(index + direction + liveTvChannels.length) % liveTvChannels.length];
  if (next) switchDockChannel(next.id);
}
export function attachVideo(selection: VideoSelection, slot: HTMLElement, href: string, path: string) {
  const same = item?.kind === selection.kind && (selection.kind === "movie"
    ? item.kind === "movie" && item.src === selection.src
    : item.kind === "live" && item.channel.id === selection.channel.id);
  const session = same && item ? item.session : ++sequence;
  const { onError, onSlowLoadingChange, onChannelChange, overlay, ...media } = selection;
  item = { ...media, href, path, session, slot, callbacks: { onError,
    ...(onSlowLoadingChange ? { onSlowLoadingChange } : {}),
    ...(onChannelChange ? { onChannelChange } : {}), ...(overlay ? { overlay } : {}) } };
  emit();
  return () => {
    if (item?.slot !== slot) return;
    // Detach presentation only: the root-owned media instance and its buffer survive.
    item = { ...item, slot: null, callbacks: { onError: closeDock } };
    emit();
  };
}
export const useDockItem = () => useSyncExternalStore(
  listener => { listeners.add(listener); return () => { listeners.delete(listener); }; },
  () => item, () => null,
);