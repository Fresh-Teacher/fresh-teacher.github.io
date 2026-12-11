import { useLayoutEffect, useRef } from "react";
import { attachVideo, type VideoSelection } from "@/lib/freshflix/video-dock";

/** Pages reserve space; the root keeps the actual video mounted across navigation. */
export function PersistentVideoSlot({ selection }: { selection: VideoSelection }) {
  const slot = useRef<HTMLDivElement>(null);
  const latest = useRef(selection);
  latest.current = selection;
  const identity = selection.kind === "movie" ? selection.src : selection.channel.id;
  useLayoutEffect(() => {
    if (!slot.current) return;
    const current = latest.current;
    return attachVideo({ ...current, onError: () => latest.current.onError(),
      onSlowLoadingChange: slow => latest.current.onSlowLoadingChange?.(slow),
      onChannelChange: id => latest.current.onChannelChange?.(id),
    }, slot.current, window.location.pathname + window.location.search, window.location.pathname);
  }, [identity]);
  return <div ref={slot} className="h-full w-full" data-video-slot={identity} />;
}