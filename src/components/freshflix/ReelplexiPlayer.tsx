import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { getReelplexiPlayer } from "@/lib/freshflix/reelplexi-api";
import { closePageDock } from "@/lib/freshflix/video-dock";
import { Button } from "./ui/button";
import { VideoLoader } from "./VideoLoader";

const MoviePlayer = lazy(() => import("./MoviePlayer"));
type Stage = "idle" | "stream" | "refresh" | "embed" | "failed";
type Active = "stream" | "refresh" | "embed";

/**
 * Plays the film in FreshFlix's own player. A failed video gets one fresh link, then
 * Reelplexi's hosted player, then a clear error: it never retries in a loop or spins forever.
 */
export function ReelplexiPlayer({ id, title, poster }: { id: string; title: string; poster: string | null }) {
  const [stage, setStage] = useState<Stage>("idle");
  const [link, setLink] = useState<{ url: string; mode: "stream" | "embed" } | null>(null);
  const [message, setMessage] = useState("");
  const [slow, setSlow] = useState(false);
  const run = useRef(0);
  useEffect(() => () => { run.current++; }, []);

  const stop = (error: string) => {
    run.current++;
    closePageDock(window.location.pathname);
    setLink(null); setSlow(false); setStage("failed");
    setMessage(error || "This movie could not be played. Please try again.");
  };
  const open = (next: Active) => {
    const token = ++run.current;
    closePageDock(window.location.pathname);
    setStage(next); setLink(null); setSlow(false); setMessage("");
    getReelplexiPlayer(id, next === "embed" ? "embed" : "stream").then(result => {
      if (run.current !== token) return;
      if (result.ok) setLink(result.data);
      // A refused link will be refused again, so skip the refresh; a missing connection or a
      // website address Reelplexi has not allowed ends here, since the other player is refused too.
      else if (next === "embed" || result.status === 503 || result.status === 403) stop(result.error);
      else open("embed");
    }).catch(() => { if (run.current === token) stop(""); });
  };
  const playbackFailed = () => { if (stage === "stream") open("refresh"); else if (stage === "refresh") open("embed"); else stop(""); };
  const busy = stage !== "idle" && stage !== "failed" && !link;

  return <div>
    {slow && link?.mode === "stream" && <div role="status" className="mb-3 text-sm text-foreground">
      The video is taking longer than usual to start. Check your connection, or try the alternative player.
      <Button variant="secondary" size="sm" className="ml-2" onClick={() => open("embed")}>Try alternative player</Button>
    </div>}
    <div className="freshflix-watch-frame relative overflow-hidden rounded-lg bg-muted" data-testid="movie-player-frame">
      {link?.mode === "embed" ? <iframe key={link.url} src={link.url} title={`${title} — Reelplexi player`} allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" className="absolute inset-0 h-full w-full border-0" />
        : link ? <Suspense fallback={<VideoLoader />}><MoviePlayer key={link.url} src={link.url} title={title} onError={playbackFailed} onSlowLoadingChange={setSlow} /></Suspense>
        : busy ? <VideoLoader />
        : stage === "failed" ? <div className="absolute inset-0 flex items-center justify-center p-4 text-center"><p role="alert" className="text-foreground">{message}</p></div>
        : poster ? <img src={poster} alt={title} width={1280} height={720} fetchPriority="high" className="h-full w-full object-contain" /> : null}
    </div>
    <p role="status" className="mt-2 min-h-5 text-xs text-muted-foreground">{!busy ? "" : stage === "refresh" ? "Refreshing the video link…" : stage === "embed" ? "Opening the alternative player…" : "Opening the movie…"}</p>
    <Button className="mt-2" disabled={busy} onClick={() => open("stream")}>{busy ? "Opening movie…" : stage === "failed" ? "Retry playback" : link ? "Reload movie" : "Play movie"}</Button>
  </div>;
}
