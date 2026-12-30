import { useEffect, useRef, useState } from "react";
import { Download, LoaderCircle, Play, X } from "lucide-react";
import { youtubeMovieUrl } from "@/lib/freshflix/playback-source";
import { api, ApiError } from "./api";
import {
  buildPlaybackReport,
  probeStreamHeaders,
  probeVideoRange,
  type StreamDiagnostic,
} from "./playback-report";

export type Pick = { title: string; note: string } & (
  | { kind: "movies" | "series"; id: string }
  | { kind: "upload"; id: string; file: string }
  | { kind: "link"; id: string }
);
type Link = { url: string; hls: boolean; diagnostic?: StreamDiagnostic };
type Episode = { season: number; episode: number; title: string };
const err = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong");
const link = (what: "stream" | "download", path: string) =>
  api<Link>(`/api/studio/api-media?what=${what}&path=${encodeURIComponent(path)}`);
const length = (s: number) =>
  s >= 3600
    ? `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`
    : `${Math.floor(s / 60)}m ${Math.floor(s % 60)}s`;
const save = (url: string, name = "") => {
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
};
/** Starts a download and says so. Used by the button on each title. */
export async function startDownload(m: Pick) {
  if (m.kind === "link" && youtubeMovieUrl(m.id)) window.open(m.id, "_blank", "noopener");
  else if (m.kind === "link") save(m.id, `${m.title}.mp4`);
  else if (m.kind === "upload") save(`/api/studio/preview?id=${m.id}`, m.file || `${m.title}.mp4`);
  else save((await link("download", `movie/${m.id}`)).url, `${m.title}.mp4`);
}

/** The Studio's own player for checking a title. It works even while API titles are hidden from customers. */
export function ApiPlayer({ m, close }: { m: Pick; close: () => void }) {
  const video = useRef<HTMLVideoElement>(null),
    probeGeneration = useRef(0),
    [list, setList] = useState<Episode[] | null>(null),
    [at, setAt] = useState<Episode | null>(null),
    [src, setSrc] = useState<Link | null>(null),
    [hosted, setHosted] = useState(""),
    [mode, setMode] = useState<"direct" | "hosted">("direct"),
    [directFailure, setDirectFailure] = useState(""),
    [retry, setRetry] = useState(0),
    [state, setState] = useState("Getting the video link…"),
    [bad, setBad] = useState(false),
    [saving, setSaving] = useState(""),
    [mediaCode, setMediaCode] = useState(0),
    [mediaHint, setMediaHint] = useState(""),
    [apiStatus, setApiStatus] = useState<number | null>(null),
    [copied, setCopied] = useState(""),
    [probe, setProbe] = useState(""),
    [rangeProbe, setRangeProbe] = useState(""),
    [probeBusy, setProbeBusy] = useState(false);
  const say = (text: string, failed = false) => {
    setState(text);
    setBad(failed);
  };
  const path =
    m.kind === "movies"
      ? `movie/${m.id}`
      : m.kind === "series" && at
        ? `tv/${m.id}/${at.season}/${at.episode}`
        : "";
  useEffect(() => {
    if (m.kind !== "series") return;
    let live = true;
    setList(null);
    setAt(null);
    say("Getting the episodes…");
    api<{ episodes: Episode[] }>(`/api/studio/api-media?series=${encodeURIComponent(m.id)}`)
      .then((d) => {
        if (!live) return;
        setList(d.episodes);
        if (d.episodes[0]) setAt(d.episodes[0]);
        else say("Reelplexi has no episodes for this series yet.", true);
      })
      .catch((e) => live && say(err(e), true));
    return () => {
      live = false;
    };
  }, [m.kind, m.id]);
  useEffect(() => {
    let live = true;
    setSrc(null);
    setMediaCode(0);
    setMediaHint("");
    setApiStatus(null);
    setCopied("");
    probeGeneration.current++;
    setProbe("");
    setRangeProbe("");
    setProbeBusy(false);
    setHosted("");
    setSaving("");
    if (m.kind === "link") {
      const tube = youtubeMovieUrl(m.id);
      if (tube) {
        setHosted(`https://www.youtube-nocookie.com/embed/${tube.split("v=")[1]}`);
        say("YouTube video. Press play inside the frame.");
        return;
      }
      say("Opening the link…");
      setSrc({ url: m.id, hls: /\.m3u8(?:[?#]|$)/i.test(m.id) });
      return;
    }
    if (m.kind === "upload") {
      say("Loading the uploaded video…");
      setSrc({ url: `/api/studio/preview?id=${m.id}`, hls: false });
      return;
    }
    if (!path) return;
    say(mode === "hosted" ? "Opening the Reelplexi player…" : "Getting a fresh direct video link…");
    void (async () => {
      if (mode === "hosted") {
        const { player } = await api<{ player: string }>(
          `/api/studio/api-media?what=player&path=${encodeURIComponent(path)}`,
        );
        if (!live) return;
        if (!player) throw new Error("Reelplexi did not return a player.");
        setApiStatus(200);
        setHosted(player);
        say("Reelplexi player available. Press play inside the frame.");
        return;
      }
      const l = await link("stream", path);
      if (!live) return;
      if (!/^https:\/\//i.test(l.url))
        throw new Error("Provider returned an invalid video address.");
      say("Direct video link received. Loading…");
      setApiStatus(200);
      setSrc(l);
    })().catch((e) => {
      if (!live) return;
      if (e instanceof ApiError) setApiStatus(e.status);
      if (mode === "direct") setDirectFailure(err(e));
      say(err(e), true);
    });
    return () => {
      live = false;
    };
  }, [m.kind, m.id, path, mode, retry]);
  const failedDirect = (message: string) => {
    if (path) setDirectFailure(message);
    say(message, true);
  };
  // Never switch playback methods after a failure: this is an explicit comparison.
  const selectMode = (next: "direct" | "hosted") => {
    if (next === "direct") setDirectFailure("");
    setMode(next);
    setRetry((n) => n + 1);
  };
  const retrySelected = () => selectMode(mode);
  useEffect(() => {
    const v = video.current;
    if (!v || !src) return;
    let stop = () => {},
      gone = false;
    // For provider streams only the video information is loaded first; the viewer then presses Play.
    // Existing local upload previews keep their previous autoplay behavior.
    const playUpload = () => {
      if (m.kind === "upload") void v.play().catch(() => undefined);
    };
    if (
      (src.hls || /\.m3u8(?:[?#]|$)/i.test(src.url)) &&
      !v.canPlayType("application/vnd.apple.mpegurl")
    ) {
      void import("hls.js")
        .then(({ default: Hls }) => {
          if (gone) return;
          if (!Hls.isSupported()) {
            failedDirect("This browser does not support HLS video.");
            return;
          }
          const h = new Hls({ enableWorker: true });
          stop = () => h.destroy();
          h.on(Hls.Events.ERROR, (_, d) => {
            if (!gone && d.fatal)
              failedDirect(
                "HLS playback failed (" + d.type + (d.details ? ": " + d.details : "") + ").",
              );
          });
          h.loadSource(src.url);
          h.attachMedia(v);
          if (m.kind === "upload") h.on(Hls.Events.MANIFEST_PARSED, playUpload);
        })
        .catch(() => !gone && failedDirect("Could not load the HLS player."));
    } else {
      v.src = src.url;
      v.load();
      playUpload();
    }
    return () => {
      gone = true;
      stop();
      v.removeAttribute("src");
      v.load();
    };
  }, [src, m.kind]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === "Escape" && close();
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [close]);
  const download = async () => {
    setSaving("Getting the download link…");
    try {
      if (m.kind === "upload" || m.kind === "link") await startDownload(m);
      else
        save(
          (await link("download", path)).url,
          `${m.title}${at ? ` S${at.season}E${at.episode}` : ""}.mp4`,
        );
      setSaving("Download started. Check your browser's downloads.");
    } catch (e) {
      setSaving(`Download failed: ${err(e)}`);
    }
  };
  const seasons = [...new Set((list || []).map((e) => e.season))];
  const report = buildPlaybackReport({
    app: "Fresh TV",
    mode: mode === "direct" ? "Direct" : "Provider embedded",
    url: src?.url,
    hls: src?.hls,
    recordId: path.replace(/^movie\//, ""),
    diagnostic: src?.diagnostic,
    result:
      bad || mediaCode
        ? "Failed"
        : state === "Direct video is playing."
          ? "Playing"
          : hosted
            ? "Embedded frame loaded; playback unverified"
            : state.startsWith("Direct player ready")
              ? "Ready"
              : src
                ? "Loading"
                : "Requesting",
    mediaCode,
    mediaHint,
    pageOrigin: typeof window === "undefined" ? "" : window.location.origin,
    apiStatus,
    probe,
    rangeProbe,
    startup: "metadata first; manual Play",
  });
  async function checkHeaders() {
    if (!src?.url || m.kind === "upload") return;
    const attempt = ++probeGeneration.current;
    setProbeBusy(true);
    setProbe("");
    const result = await probeStreamHeaders(src.url);
    if (attempt === probeGeneration.current) {
      setProbe(result);
      setProbeBusy(false);
    }
  }
  async function checkRange() {
    if (!src?.url || m.kind === "upload") return;
    const attempt = ++probeGeneration.current;
    setProbeBusy(true);
    setRangeProbe("");
    const result = await probeVideoRange(src.url);
    if (attempt === probeGeneration.current) {
      setRangeProbe(result);
      setProbeBusy(false);
    }
  }
  async function copyReport() {
    try {
      await navigator.clipboard.writeText(report);
      setCopied("Report copied");
    } catch {
      setCopied("Copy the report text below");
    }
  }
  return (
    <div className="fs-modal" role="dialog" aria-modal="true" aria-label={m.title} onClick={close}>
      <div onClick={(e) => e.stopPropagation()}>
        <header>
          <div>
            <h2>{m.title}</h2>
            <small>{m.note}</small>
            <p className="fs-note" style={{ margin: "4px 0 0" }}>
              {m.kind === "link"
                ? "Video link"
                : m.kind === "upload"
                  ? "Uploaded video"
                  : mode === "direct"
                    ? "Reelplexi · Fresh TV direct player"
                    : "Reelplexi · Provider embedded player"}
            </p>
          </div>
          <button aria-label="Close player" onClick={close} autoFocus>
            <X size={20} />
          </button>
        </header>
        {hosted && (
          <iframe
            key={hosted}
            src={hosted}
            title={m.title}
            allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        )}
        {src && !hosted && (
          <video
            ref={video}
            controls
            playsInline
            preload={m.kind === "upload" ? "auto" : "metadata"}
            controlsList="nodownload"
            onLoadedMetadata={(e) => {
              if (!src || hosted) return;
              say(
                `Direct player ready${Number.isFinite(e.currentTarget.duration) ? `, ${length(e.currentTarget.duration)} long` : ""}. Press play.`,
              );
            }}
            onWaiting={() => src && !hosted && say("Loading more of the video…")}
            onPlaying={() => {
              if (src && !hosted) {
                setDirectFailure("");
                setMediaCode(0);
                setMediaHint("");
                say("Direct video is playing.");
              }
            }}
            onError={() => {
              if (!src || hosted || mode === "hosted" || !video.current?.error) return;
              const code = video.current.error.code;
              setMediaCode(code);
              setMediaHint(video.current.error.message || "");
              const reasons: Record<number, string> = {
                1: "Playback interrupted",
                2: "Video network connection failed",
                3: "Video decoding failed",
                4: "The returned video format or source is unsupported",
              };
              failedDirect(
                (reasons[code] || "Direct video failed") + " (media code " + code + ").",
              );
            }}
          />
        )}
        {!src && !hosted && (
          <div
            style={{
              aspectRatio: "16 / 9",
              background: "#101419",
              display: "grid",
              placeItems: "center",
              borderRadius: 8,
            }}
          >
            <span className="fs-note">{bad ? "No video loaded" : "Waiting for video…"}</span>
          </div>
        )}
        <p className={bad ? "fs-error" : "fs-note"} role="status">
          {!bad && /…$/.test(state) && <LoaderCircle size={15} className="fs-spin" />} {state}
        </p>
        {directFailure && mode === "hosted" && (
          <p className="fs-note">Direct video: {directFailure}</p>
        )}
        {!!list?.length && at && (
          <div className="fs-pick">
            <select
              aria-label="Season"
              value={at.season}
              onChange={(e) => {
                setAt(list.find((x) => x.season === Number(e.target.value)) || at);
                selectMode("direct");
              }}
            >
              {seasons.map((s) => (
                <option key={s} value={s}>
                  Season {s}
                </option>
              ))}
            </select>
            <select
              aria-label="Episode"
              value={at.episode}
              onChange={(e) => {
                setAt(
                  list.find(
                    (x) => x.season === at.season && x.episode === Number(e.target.value),
                  ) || at,
                );
                selectMode("direct");
              }}
            >
              {list
                .filter((x) => x.season === at.season)
                .map((x) => (
                  <option key={x.episode} value={x.episode}>
                    Episode {x.episode}
                    {x.title ? `: ${x.title}` : ""}
                  </option>
                ))}
            </select>
          </div>
        )}
        <div className="fs-actions">
          {!!path && (
            <>
              <button
                className={mode === "direct" ? "fm-primary" : "fm-secondary"}
                aria-pressed={mode === "direct"}
                onClick={() => selectMode("direct")}
              >
                <Play size={16} /> Direct player
              </button>
              <button
                className={mode === "hosted" ? "fm-primary" : "fm-secondary"}
                aria-pressed={mode === "hosted"}
                onClick={() => selectMode("hosted")}
              >
                Provider player
              </button>
            </>
          )}
          <button
            className="fm-secondary"
            disabled={m.kind === "series" && !path}
            onClick={retrySelected}
          >
            Retry selected player
          </button>
          {src && !hosted && (
            <button
              className="fm-secondary"
              onClick={() => void video.current?.play().catch(() => undefined)}
            >
              <Play size={16} /> Play
            </button>
          )}
          <button
            className="fm-primary"
            disabled={m.kind === "series" && !at}
            onClick={() => void download()}
          >
            <Download size={16} /> Download
          </button>
        </div>
        {!!path && (
          <details style={{ marginTop: 10 }}>
            <summary style={{ cursor: "pointer" }}>Playback details</summary>
            <pre
              className="fs-note"
              style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", fontSize: 12 }}
            >
              {report}
            </pre>
            {src && (
              <button
                type="button"
                disabled={probeBusy}
                className="fm-secondary"
                onClick={() => void checkHeaders()}
              >
                {probeBusy ? "Checking headers…" : "Check stream headers"}
              </button>
            )}
            {src && (
              <button
                type="button"
                disabled={probeBusy}
                className="fm-secondary"
                onClick={() => void checkRange()}
              >
                Check video response
              </button>
            )}{" "}
            <button type="button" className="fm-secondary" onClick={() => void copyReport()}>
              Copy playback report
            </button>
            {copied && (
              <p className="fs-note" role="status">
                {copied}
              </p>
            )}
          </details>
        )}
        {saving && (
          <p className={/^Download failed/.test(saving) ? "fs-error" : "fs-note"} role="status">
            {saving}
          </p>
        )}
      </div>
    </div>
  );
}
