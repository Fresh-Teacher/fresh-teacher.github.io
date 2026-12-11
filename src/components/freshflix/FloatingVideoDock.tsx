import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { createPortal } from "react-dom";
import { useLocation, useRouter } from "@tanstack/react-router";
import { Maximize2, X } from "lucide-react";
import { Button } from "@/components/freshflix/ui/button";
import { closeDock, switchDockChannel, useDockItem } from "@/lib/freshflix/video-dock";

import { exitExternalVideoWindow, registerVideoHost, useExternalVideoWindow } from "@/lib/freshflix/video-pip";

const MoviePlayback = lazy(() => import("./MoviePlayer").then(module => ({ default: module.MoviePlayback })));
const LiveTvPlayback = lazy(() => import("./LiveTvPlayer").then(module => ({ default: module.LiveTvPlayback })));

/** One media instance, displayed over its page slot or in a compact top-layer window. */
export function FloatingVideoDock() {
  const item = useDockItem();
  const external = useExternalVideoWindow();
  const router = useRouter();
  const pathname = useLocation({ select: location => location.pathname });
  const floating = Boolean(item && (!item.slot?.isConnected || pathname !== item.path));
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  const frame = useRef<HTMLElement>(null);
  const [rect, setRect] = useState<CSSProperties>({});
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  useLayoutEffect(() => {
    // A stable portal container carries React's event delegation into Document PiP.
    const element = document.createElement("div");
    document.body.append(element);
    setContainer(element);
    const unregister = registerVideoHost(element);
    return () => { unregister(); element.remove(); };
  }, []);
  useEffect(() => { setOffset({ x: 0, y: 0 }); }, [item?.session]);
  useLayoutEffect(() => {
    const slot = item?.slot;
    if (floating || external || !slot) return;
    let scheduled = 0;
    const position = () => {
      scheduled = 0;
      const box = slot.getBoundingClientRect();
      setRect(previous => previous.left === box.left && previous.top === box.top && previous.width === box.width && previous.height === box.height
        ? previous : { left: box.left, top: box.top, width: box.width, height: box.height });
    };
    const schedule = () => { if (!scheduled) scheduled = requestAnimationFrame(position); };
    position();
    const observer = new ResizeObserver(schedule);
    observer.observe(slot);
    window.addEventListener("scroll", schedule, true);
    window.addEventListener("resize", schedule);
    return () => { cancelAnimationFrame(scheduled); observer.disconnect(); window.removeEventListener("scroll", schedule, true); window.removeEventListener("resize", schedule); };
  }, [item?.slot, floating, external]);
  useLayoutEffect(() => {
    const element = frame.current;
    if (!element) return;
    // Native popovers sit above even the document viewer's maximum z-index and fullscreen layer.
    const raise = () => {
      if (!element.showPopover || !element.hasAttribute('popover')) return;
      if (element.matches(":popover-open")) element.hidePopover();
      if (floating && !external) element.showPopover();
    };
    const scheduled = requestAnimationFrame(raise);
    document.addEventListener("fullscreenchange", raise);
    return () => { cancelAnimationFrame(scheduled); document.removeEventListener("fullscreenchange", raise); };
  }, [floating, item?.session, pathname, external]);
  if (!item || !container) return null;
  const title = item.kind === "movie" ? item.title : `${item.channel.name} live`;
  const onDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (external) return;
    drag.current = { x: event.clientX, y: event.clientY, ox: offset.x, oy: offset.y };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const start = drag.current;
    const box = frame.current?.getBoundingClientRect();
    if (!start || !box) return;
    const bottom = document.querySelector('.app-bottom-nav')?.getBoundingClientRect().top ?? window.innerHeight;
    const x = start.ox + event.clientX - start.x;
    const y = start.oy + event.clientY - start.y;
    setOffset({ x: Math.max(8 - (box.left - offset.x), Math.min(x, window.innerWidth - box.width - 8 - (box.left - offset.x))),
      y: Math.max(8 - (box.top - offset.y), Math.min(y, bottom - box.height - 8 - (box.top - offset.y))) });
  };
  const changeChannel = (id: string) => {
    switchDockChannel(id);
    if (!floating && !external) router.history.replace(`/freshflix/live?channel=${encodeURIComponent(id)}`);
  };
  return <>
    {external && createPortal(<div className="external-video-app-controls" role="region" aria-label="Picture in Picture playback">
      <p>{title}</p>
      <Button variant="ghost" size="icon" aria-label="Return video to app" title="Return video to app" onClick={exitExternalVideoWindow}><Maximize2 /></Button>
      <Button variant="ghost" size="icon" aria-label="Close video player" title="Close video player" onClick={closeDock}><X /></Button>
    </div>, document.body)}
    {createPortal(<aside ref={frame} popover={floating && !external ? "manual" : undefined}
    aria-label={floating ? `Mini player: ${title}` : `Video player: ${title}`}
    className={`persistent-video-frame dark ${external ? "persistent-video-external" : ""} ${floating ? "persistent-video-floating" : "persistent-video-full"}`}
    style={floating ? { transform: `translate(${offset.x}px, ${offset.y}px)` } : rect}>
    <div hidden={!floating && !external} className="persistent-video-header" onPointerDown={onDown} onPointerMove={onMove}
      onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}>
      <p>{title}</p><div onPointerDown={event => event.stopPropagation()}>
        <Button variant="ghost" size="icon" aria-label="Open full player" title="Open full player" onClick={() => router.history.push(item.href)}><Maximize2 /></Button>
        <Button variant="ghost" size="icon" aria-label="Close mini player" title="Close mini player" onClick={closeDock}><X /></Button>
      </div>
    </div>
    <div className="persistent-video-content"><Suspense fallback={null}>
      {item.kind === "movie" ? <MoviePlayback key={item.session} src={item.src} title={item.title} youtube={item.youtube} mini={floating || external} {...item.callbacks} />
        : <LiveTvPlayback channel={item.channel} mini={floating || external} {...item.callbacks} onChannelChange={changeChannel} />}
    </Suspense></div>
  </aside>, container)}
  </>;
}