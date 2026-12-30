import { useEffect, useRef, useState, type DragEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  CircleAlert,
  CloudUpload,
  Film,
  ImagePlus,
  LockKeyhole,
  Pause,
  Play,
  Sparkles,
  Upload as UploadIcon,
  Video,
} from "lucide-react";
import { api, size } from "./api";
import { applyDetection, detectMovie, type MovieDetection } from "./movie-autofill";
import { MOVIE_FILE_ACCEPT, MOVIE_FILE_PATTERN, uploadMovieFile } from "./movie-upload";
import type { UploadProgress } from "./parallel-upload";
import { coverFromVideo } from "./frame";
import { Field, Heading, Status, type Notify, type Title, type Vj } from "./ui";

export const GENRES = [
  "Action",
  "Drama",
  "Comedy",
  "Romance",
  "Thriller",
  "Adventure",
  "Mystery",
  "Horror",
  "Family",
  "Sci-Fi",
  "Documentary",
  "Animation",
  "Crime",
  "Fantasy",
];
export type Form = {
  id: string;
  title: string;
  kind: string;
  genre: string;
  synopsis: string;
  year: number;
  minutes: number;
  rating: string;
  language: string;
  vjId: string;
  posterUrl: string;
  featured: boolean;
  rightsConfirmed: boolean;
};
export const blank = (): Form => ({
  id: "",
  title: "",
  kind: "Movie",
  genre: "",
  synopsis: "",
  year: new Date().getFullYear(),
  minutes: 90,
  rating: "",
  language: "Luganda",
  vjId: "",
  posterUrl: "",
  featured: false,
  rightsConfirmed: false,
});
export const toForm = (t: Title): Form => ({
  id: t.id,
  title: t.title,
  kind: t.kind,
  genre: t.genre,
  synopsis: t.synopsis,
  year: t.year,
  minutes: t.minutes,
  rating: t.rating,
  language: t.language,
  vjId: t.vj_id || "",
  posterUrl: t.poster_url,
  featured: !!t.featured,
  rightsConfirmed: !!t.rights_confirmed,
});
const eta = (s: number) =>
  s >= 3600
    ? Math.floor(s / 3600) + "h " + Math.ceil((s % 3600) / 60) + "m"
    : s >= 60
      ? Math.ceil(s / 60) + " min"
      : Math.max(0, s) + " sec";
export type Job = {
  titleId: string;
  title: string;
  file: File;
  status: "uploading" | "done" | "error";
  stats: UploadProgress | null;
  error?: string;
};

export function useUploader(notify: Notify, refresh: () => Promise<void>) {
  const [job, setJob] = useState<Job | null>(null),
    running = useRef(false);
  async function start(titleId: string, title: string, file: File) {
    if (running.current) {
      notify("Another movie is still uploading. Start the next one when it finishes.");
      return;
    }
    running.current = true;
    setJob({ titleId, title, file, status: "uploading", stats: null });
    try {
      await uploadMovieFile(
        { api, notify, renewOwnerSession: async () => false },
        file,
        "",
        () => {},
        titleId,
        (stats) => setJob((p) => p && { ...p, stats }),
      );
      setJob((p) => p && { ...p, status: "done" });
      notify(`“${title}” is uploaded. Check the details, then publish.`);
    } catch (e) {
      const error = e instanceof Error ? e.message : "Upload stopped";
      setJob((p) => p && { ...p, status: "error", error });
      notify(error);
    } finally {
      running.current = false;
      await refresh();
    }
  }
  return {
    job,
    start,
    clear: () => {
      if (!running.current) setJob(null);
    },
  };
}
export function JobBar({
  job,
  onOpen,
  retry,
  close,
}: {
  job: Job;
  onOpen: () => void;
  retry: () => void;
  close: () => void;
}) {
  const s = job.stats;
  return (
    <div className={`fm-bg-upload ${job.status}`} role="status">
      <button className="fm-bg-main" onClick={onOpen}>
        <span className="fm-bg-icon">
          {job.status === "done" ? (
            <CheckCircle2 size={18} />
          ) : job.status === "error" ? (
            <CircleAlert size={18} />
          ) : (
            <CloudUpload size={18} />
          )}
        </span>
        <span className="fm-bg-text">
          <strong>
            {job.status === "uploading"
              ? `Uploading ${s?.percent ?? 0}%`
              : job.status === "done"
                ? "Upload complete"
                : "Upload stopped"}
          </strong>
          <small>
            {job.title}
            {job.status === "uploading" && s && s.speedMiB > 0
              ? ` · ${s.speedMiB.toFixed(1)} MB/s · ${eta(s.etaSeconds)} left`
              : ""}
          </small>
        </span>
      </button>
      {job.status === "uploading" && (
        <span className="fm-bg-bar">
          <span style={{ width: `${s?.percent ?? 0}%` }} />
        </span>
      )}
      {job.status === "error" && (
        <button className="fm-bg-action" onClick={retry}>
          Continue
        </button>
      )}
      {job.status !== "uploading" && (
        <button className="fm-bg-close" aria-label="Close" onClick={close}>
          ×
        </button>
      )}
    </div>
  );
}

export function UploadPage({
  initial,
  titles,
  vjs,
  job,
  startUpload,
  refresh,
  notify,
  back,
  reset,
}: {
  initial: Form;
  titles: Title[];
  vjs: Vj[];
  job: Job | null;
  startUpload: (id: string, t: string, f: File) => void;
  refresh: () => Promise<void>;
  notify: Notify;
  back: () => void;
  reset: () => void;
}) {
  const [m, setM] = useState<Form>(initial),
    [file, setFile] = useState<File | null>(null),
    [scan, setScan] = useState(false),
    [found, setFound] = useState<MovieDetection | null>(null),
    [drag, setDrag] = useState(false),
    [busy, setBusy] = useState(false);
  const pick = useRef<HTMLInputElement>(null),
    cover = useRef<HTMLInputElement>(null),
    run = useRef(0),
    live = useRef(m);
  live.current = m;
  const saved = titles.find((t) => t.id === m.id),
    uploading = job?.status === "uploading",
    mine = job && job.titleId === m.id ? job : null,
    hasVideo = !!saved?.video_uid;
  useEffect(() => {
    setM(initial);
    setFile(null);
    setFound(null);
  }, [initial]);
  const set = (x: Partial<Form>) => setM((p) => ({ ...p, ...x }));
  const act = async (f: () => Promise<void>) => {
    setBusy(true);
    try {
      await f();
    } catch (e) {
      notify(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  };
  async function save(form = live.current) {
    const { id } = await api<{ id: string }>("/api/studio/titles", form);
    live.current = { ...form, id };
    setM((p) => ({ ...p, id }));
    await refresh();
    return id;
  }
  async function putCover(f: File) {
    const fd = new FormData();
    fd.append("file", f);
    const r = await fetch("/api/studio/poster", { method: "POST", body: fd }),
      d = (await r.json()) as { url?: string; error?: string };
    if (!r.ok || !d.url) throw Error(d.error || "Cover upload failed");
    const next = { ...live.current, posterUrl: d.url };
    setM(next);
    live.current = next;
    if (next.id) await save(next);
  }
  async function choose(f: File | null) {
    if (!f) return;
    if (!MOVIE_FILE_PATTERN.test(f.name) && !["video/mp4", "video/webm"].includes(f.type)) {
      notify("Choose an MP4 or WebM movie. MKV, MOV and AVI must be saved as MP4 first.");
      return;
    }
    const n = ++run.current;
    setFile(f);
    setScan(true);
    setFound(null);
    try {
      const d = await detectMovie(f, vjs);
      if (n !== run.current) return;
      setFound(d);
      if (!live.current.id) setM((p) => applyDetection(p, d));
    } catch {
      notify("Could not read this file’s details. You can type them below.");
    } finally {
      if (n === run.current) setScan(false);
    }
  }
  const drop = (e: DragEvent) => {
    e.preventDefault();
    setDrag(false);
    void choose(e.dataTransfer.files[0] || null);
  };
  const begin = () =>
    void act(async () => {
      if (!file) return;
      const form = {
        ...live.current,
        title: live.current.title || found?.title || file.name.replace(/\.\w+$/, ""),
      };
      const id = await save(form);
      setM((p) => ({ ...p, title: form.title }));
      if (!form.posterUrl)
        void coverFromVideo(file)
          .then(putCover)
          .catch(() => {});
      startUpload(id, form.title, file);
    });
  const s = mine?.stats;
  return (
    <>
      <Heading
        title={m.id ? "Edit movie" : "Upload a movie"}
        text="Choose the movie from your computer, check the details, then publish it."
      >
        <button className="fm-secondary" onClick={back}>
          <ArrowLeft size={17} /> Back to movies
        </button>
      </Heading>
      <section className="fm-smart-import">
        <div className="fm-smart-intro">
          <div className="fm-smart-icon">
            <Sparkles size={24} />
          </div>
          <div>
            <h2>Choose the video. The details fill in.</h2>
            <p>
              Reads the file name, the labels inside the file and the video length, right here in
              your browser.
            </p>
          </div>
        </div>
        <div className="fm-smart-main">
          <button
            className={`fm-smart-pick ${drag ? "is-dragging" : ""}`}
            disabled={scan || busy}
            onClick={() => pick.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDrag(true);
            }}
            onDragLeave={() => setDrag(false)}
            onDrop={drop}
          >
            <CloudUpload size={23} />
            <span>
              <strong>
                {drag ? "Drop your movie here" : file ? file.name : "Select your movie file"}
              </strong>
              <small>
                {file
                  ? `${size(file.size)} · choose a different file`
                  : "Drag a movie here or click to open your folders · MP4 or WebM · up to 20 GB"}
              </small>
            </span>
            <ArrowRight size={18} />
          </button>
          <input
            ref={pick}
            type="file"
            hidden
            accept={MOVIE_FILE_ACCEPT}
            aria-label="Movie file"
            onChange={(e) => {
              const f = e.target.files?.[0] || null;
              e.target.value = "";
              void choose(f);
            }}
          />
          <div className="fm-smart-results">
            {scan ? (
              <div className="fm-smart-loading">
                <span className="fm-smart-spinner" />
                <div>
                  <strong>Reading the movie…</strong>
                  <p>Looking for the title, VJ, year and length.</p>
                </div>
              </div>
            ) : found ? (
              <>
                <div className="fm-smart-detected">
                  {(
                    [
                      ["TITLE", found.title],
                      ["VJ", found.vjName || "Choose below"],
                      ["YEAR", found.year || "Not found"],
                      ["LENGTH", found.minutes ? found.minutes + " min" : "Not found"],
                      ["QUALITY", found.resolution || "Not found"],
                      ["GENRE", found.genre || "Choose below"],
                    ] as [string, string | number][]
                  ).map(([k, v]) => (
                    <div key={k}>
                      <small>{k}</small>
                      <strong>{v}</strong>
                    </div>
                  ))}
                </div>
                {m.id && (
                  <div className="fm-smart-apply">
                    <span>This movie already has details.</span>
                    <button
                      className="fm-secondary"
                      onClick={() => setM((p) => applyDetection(p, found))}
                    >
                      Use these instead
                    </button>
                  </div>
                )}
              </>
            ) : (
              <p className="fm-smart-idle">
                Nothing is uploaded while the file is being read. You can change every detail before
                publishing.
              </p>
            )}
          </div>
        </div>
        <div className="fm-smart-actions">
          <div>
            <LockKeyhole size={16} /> Customers see nothing until you press Publish.
          </div>
          <button
            className="fm-primary"
            disabled={!file || scan || busy || uploading}
            onClick={begin}
          >
            <CloudUpload size={17} />
            {uploading ? "Uploading…" : "Save & upload video"}
          </button>
        </div>
        {mine && (
          <div className="fm-live-transfer" role="status">
            <div>
              <strong>
                {mine.status === "done"
                  ? "Upload complete ✓"
                  : mine.status === "error"
                    ? "Upload stopped"
                    : "Uploading your movie"}
              </strong>
              <span>
                {s
                  ? `${s.percent}% · ${size(s.uploadedBytes)} of ${size(s.totalBytes)}${mine.status === "uploading" && s.speedMiB ? ` · ${s.speedMiB.toFixed(1)} MB/s · ${eta(s.etaSeconds)} left` : ""}`
                  : "Starting…"}
              </span>
            </div>
            <div className="fm-live-transfer-track">
              <div style={{ width: (s?.percent ?? 0) + "%" }} />
            </div>
          </div>
        )}
      </section>
      <div className="fm-editor-layout">
        <div className="fm-editor-main">
          <section className="fm-panel fm-form-panel">
            <div className="fm-section-title">
              <span className="fm-section-icon">
                <Film size={21} />
              </span>
              <div>
                <h2>Movie details</h2>
                <p>What customers will see</p>
              </div>
            </div>
            <div className="fm-form-grid">
              <Field label="Movie title *">
                <input value={m.title} onChange={(e) => set({ title: e.target.value })} />
              </Field>
              <Field label="VJ">
                <select value={m.vjId} onChange={(e) => set({ vjId: e.target.value })}>
                  <option value="">No VJ / not translated</option>
                  {vjs
                    .filter((v) => v.status === "active" || v.id === m.vjId)
                    .map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name}
                      </option>
                    ))}
                </select>
              </Field>
              <Field label="Category">
                <select value={m.genre} onChange={(e) => set({ genre: e.target.value })}>
                  <option value="">Select a category</option>
                  {GENRES.map((g) => (
                    <option key={g}>{g}</option>
                  ))}
                </select>
              </Field>
              <Field label="Release year">
                <input
                  type="number"
                  min={1900}
                  max={2100}
                  value={m.year}
                  onChange={(e) => set({ year: Number(e.target.value) })}
                />
              </Field>
              <Field label="Length (minutes)">
                <input
                  type="number"
                  min={1}
                  value={m.minutes}
                  onChange={(e) => set({ minutes: Number(e.target.value) })}
                />
              </Field>
              <Field label="Age rating">
                <select value={m.rating} onChange={(e) => set({ rating: e.target.value })}>
                  <option value="">Select a rating</option>
                  {["G", "PG", "13+", "16+", "18+"].map((r) => (
                    <option key={r}>{r}</option>
                  ))}
                </select>
              </Field>
              <Field label="Language">
                <input value={m.language} onChange={(e) => set({ language: e.target.value })} />
              </Field>
              <div className="fm-full-span">
                <Field label="Description">
                  <textarea
                    rows={4}
                    value={m.synopsis}
                    onChange={(e) => set({ synopsis: e.target.value })}
                  />
                </Field>
              </div>
            </div>
            <div className="fm-form-footer">
              <button
                className="fm-primary"
                disabled={busy || !m.title}
                onClick={() =>
                  void act(async () => {
                    await save();
                    notify("Saved");
                  })
                }
              >
                <Check size={17} /> Save details
              </button>
            </div>
          </section>
          <section className="fm-panel fm-form-panel">
            <div className="fm-section-title">
              <span className="fm-section-icon">
                <ImagePlus size={21} />
              </span>
              <div>
                <h2>Cover photo</h2>
                <p>A tall picture works best. JPG, PNG or WebP, up to 8 MB</p>
              </div>
            </div>
            <div className="fm-artwork-row">
              <button
                className="fm-poster-preview"
                aria-label="Upload cover"
                onClick={() => cover.current?.click()}
              >
                {m.posterUrl ? (
                  <img src={m.posterUrl} alt="Movie cover" />
                ) : (
                  <>
                    <ImagePlus size={32} />
                    <span>Add cover</span>
                  </>
                )}
              </button>
              <div className="fm-artwork-info">
                <p>If you don’t add one, a picture from the movie is used.</p>
                <input
                  ref={cover}
                  type="file"
                  hidden
                  accept="image/jpeg,image/png,image/webp"
                  aria-label="Cover file"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    if (f) void act(() => putCover(f));
                  }}
                />
                <div className="fs-actions">
                  <button
                    className="fm-secondary"
                    disabled={busy}
                    onClick={() => cover.current?.click()}
                  >
                    <UploadIcon size={17} /> Upload cover
                  </button>
                  {file && (
                    <button
                      className="fm-secondary"
                      disabled={busy}
                      onClick={() =>
                        void act(async () =>
                          putCover(await coverFromVideo(file, 0.1 + Math.random() * 0.7)),
                        )
                      }
                    >
                      Take a picture from the movie
                    </button>
                  )}
                </div>
              </div>
            </div>
          </section>
          {hasVideo && (
            <section className="fm-panel fm-form-panel">
              <div className="fm-section-title">
                <span className="fm-section-icon">
                  <Video size={21} />
                </span>
                <div>
                  <h2>Watch before publishing</h2>
                  <p>
                    {saved!.source_file} · {size(saved!.file_bytes)}
                  </p>
                </div>
              </div>
              <div className="fm-preview-video">
                <video
                  key={saved!.video_uid}
                  src={`/api/studio/preview?id=${m.id}`}
                  controls
                  preload="metadata"
                  playsInline
                  style={{ width: "100%", height: "100%" }}
                />
              </div>
            </section>
          )}
        </div>
        <aside className="fm-editor-aside">
          <section className="fm-panel fm-publish-card">
            <div className="fm-panel-heading">
              <div>
                <h2>Publish</h2>
                <p>Show this movie to customers</p>
              </div>
            </div>
            <div className="fm-publish-state">
              <Status status={saved?.status || "draft"} />
              <span>{hasVideo ? "Video ready" : "No video yet"}</span>
            </div>
            <label className="fm-checkbox">
              <input
                type="checkbox"
                checked={m.featured}
                onChange={(e) => set({ featured: e.target.checked })}
              />
              <span>
                <b>Feature this movie</b>
                <small>Mark it for the top of the page</small>
              </span>
            </label>
            <label className="fm-checkbox">
              <input
                type="checkbox"
                checked={m.rightsConfirmed}
                onChange={(e) => set({ rightsConfirmed: e.target.checked })}
              />
              <span>
                <b>I confirm distribution rights</b>
                <small>For the film and for the VJ translation</small>
              </span>
            </label>
            <div className="fm-publish-buttons">
              {saved?.status === "published" ? (
                <button
                  className="fm-secondary fm-unpublish"
                  disabled={busy}
                  onClick={() =>
                    void act(async () => {
                      await api("/api/studio/publish", { id: m.id, action: "unpublish" });
                      await refresh();
                      notify("Hidden from customers");
                    })
                  }
                >
                  <Pause size={16} /> Unpublish
                </button>
              ) : (
                <button
                  className="fm-primary"
                  disabled={busy || !hasVideo || (uploading && !!mine)}
                  onClick={() =>
                    void act(async () => {
                      const name = m.title;
                      await save();
                      await api("/api/studio/publish", { id: live.current.id, action: "publish" });
                      await refresh();
                      notify(`“${name}” is live`);
                      reset();
                    })
                  }
                >
                  <Play size={16} /> Publish now
                </button>
              )}
            </div>
          </section>
        </aside>
      </div>
    </>
  );
}
