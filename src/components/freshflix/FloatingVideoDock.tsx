import { lazy, Suspense, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { useLocation, useRouter } from "@tanstack/react-router";
import { Maximize2, X } from "lucide-react";
import { closeDock, updateDockTime, useDockItem } from "@/lib/freshflix/video-dock";

const MoviePlayer = lazy(() => import("./MoviePlayer"));
const LiveTvPlayer = lazy(() => import("./LiveTvPlayer"));

/** YouTube-style floating window that keeps a movie or live channel playing while the viewer browses the app. */
export function FloatingVideoDock() {
  const item = useDockItem();
  const router = useRouter();
  const pathname = useLocation({ select: (l) => l.pathname });
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  useEffect(() => { setOffset({ x: 0, y: 0 }); }, [item?.path]);
  // Back on its own page the full player takes over (resuming from the saved time).
  if (!item || pathname === item.path) return null;
  const title = item.kind === "movie" ? item.title : `${item.channel.name} live`;
  const expand = () => { router.history.push(item.href); };
  const onDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    drag.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current; if (!d) return;
    setOffset({ x: d.ox + e.clientX - d.x, y: d.oy + e.clientY - d.y });
  };
  return (
    <aside
      aria-label={`Mini player: ${title}`}
      className="dark fixed left-3 z-[60] w-[min(180px,calc(100vw-24px))] overflow-hidden rounded-xl bg-black text-white shadow-2xl ring-1 ring-white/15 sm:w-[min(260px,calc(100vw-24px))]"
      style={{ bottom: "calc(var(--app-bottom-nav-height) + 0.75rem)", transform: `translate(${offset.x}px, ${offset.y}px)` }}
    >
      <div className="grid cursor-grab touch-none grid-cols-[minmax(0,1fr)_auto] items-center gap-1 bg-neutral-900 px-[8px] py-[4px]" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={() => { drag.current = null; }}>
        <p className="truncate text-[13px] font-medium">{title}</p>
        <div className="flex shrink-0 items-center" onPointerDown={(e) => e.stopPropagation()}>
          <button type="button" className="rounded border-0 bg-transparent p-[6px] text-white hover:bg-white/15" aria-label="Open full player" title="Open full player" onClick={expand}><Maximize2 className="size-[18px]" /></button>
          <button type="button" className="rounded border-0 bg-transparent p-[6px] text-white hover:bg-white/15" aria-label="Close mini player" title="Close mini player" onClick={closeDock}><X className="size-[18px]" /></button>
        </div>
      </div>
      <div className="relative aspect-video w-full">
        <Suspense fallback={null}>
          {item.kind === "movie" ? (
            <MoviePlayer key={item.src} mini src={item.src} title={item.title} youtube={item.youtube} startTime={item.time} onTime={updateDockTime} onError={closeDock} />
          ) : (
            <LiveTvPlayer key={item.channel.id} mini channel={item.channel} onError={closeDock} />
          )}
        </Suspense>
      </div>
    </aside>
  );
}
