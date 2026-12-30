import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  ClipboardPaste,
  Eye,
  FileUp,
  Film,
  ImagePlus,
  Link2,
  Play,
  Plus,
  Trash2,
  Tv,
} from "lucide-react";
import { api, num } from "./api";
import { ApiPlayer, type Pick } from "./ApiPlayer";
import { emptyRow, fromLink, parseEpisodes, parsePaste, pattern, type Ep, type Row } from "./paste";
import { GENRES } from "./Upload";
import { Empty, Field, Heading, type Notify, type Title, type Vj } from "./ui";

type Result = { n: number; title: string; ok: boolean; id?: string; note: string };
type Season = { season: number; start: number; text: string };
const err = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong");
const toText = (list: Ep[]) =>
  list.map((e) => (e.download ? `${e.url} | ${e.download}` : e.url)).join("\n");
/** Seasons as the boxes show them. A gap in the numbers starts a new box, so no episode changes its number. */
export function toSeasons(list: Ep[]): Season[] {
  const out: (Season & { list: Ep[] })[] = [];
  for (const e of list) {
    const last = out[out.length - 1];
    if (last && last.season === e.season && last.start + last.list.length === e.episode)
      last.list.push(e);
    else out.push({ season: e.season, start: e.episode, text: "", list: [e] });
  }
  return out.map(({ list: l, ...s }) => ({ ...s, text: toText(l) }));
}
export const fromSeasons = (s: Season[]) =>
  s.flatMap((x) => parseEpisodes(x.text, x.season, x.start));

export function SeasonBoxes({ value, set }: { value: Season[]; set: (s: Season[]) => void }) {
  const [make, setMake] = useState({ link: "", from: 1, to: 10 });
  const change = (i: number, x: Partial<Season>) =>
    set(value.map((s, n) => (n === i ? { ...s, ...x } : s)));
  const next = Math.max(0, ...value.map((s) => s.season)) + 1;
  return (
    <div className="fs-form">
      {value.map((s, i) => {
        const count = s.text.split("\n").filter((l) => l.trim()).length;
        return (
          <div className="fs-season" key={i}>
            <div className="fs-actions">
              <Field label="Season">
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={s.season}
                  onChange={(e) => change(i, { season: Number(e.target.value) })}
                />
              </Field>
              <Field label="First episode">
                <input
                  type="number"
                  min={1}
                  max={2000}
                  value={s.start}
                  onChange={(e) => change(i, { start: Number(e.target.value) })}
                />
              </Field>
              {value.length > 1 && (
                <button
                  type="button"
                  className="fm-text-button fm-text-danger"
                  onClick={() => set(value.filter((_, n) => n !== i))}
                >
                  Remove
                </button>
              )}
            </div>
            <Field
              label="Episode links, one on each line"
              hint={
                count
                  ? `Episodes ${s.start} to ${s.start + count - 1}. Add “| download link” after a link only if it is different.`
                  : "Line 1 is the first episode, line 2 the next one"
              }
            >
              <textarea
                rows={5}
                value={s.text}
                spellCheck={false}
                placeholder={"https://…\nhttps://…"}
                onChange={(e) => change(i, { text: e.target.value })}
              />
            </Field>
          </div>
        );
      })}
      <div className="fs-actions">
        <button
          type="button"
          className="fm-secondary"
          onClick={() => set([...value, { season: next, start: 1, text: "" }])}
        >
          <Plus size={16} /> Another season
        </button>
      </div>
      <details className="fs-table">
        <summary>Links differ only by a number? Make them all at once</summary>
        <div className="fs-form" style={{ marginTop: 12 }}>
          <Field label="Link with {n} where the number goes">
            <input
              value={make.link}
              spellCheck={false}
              placeholder="https://…/show_{n}.mp4"
              onChange={(e) => setMake({ ...make, link: e.target.value })}
            />
          </Field>
          <div className="fs-actions">
            <Field label="From">
              <input
                type="number"
                min={0}
                value={make.from}
                onChange={(e) => setMake({ ...make, from: Number(e.target.value) })}
              />
            </Field>
            <Field label="To">
              <input
                type="number"
                min={0}
                value={make.to}
                onChange={(e) => setMake({ ...make, to: Number(e.target.value) })}
              />
            </Field>
            <button
              type="button"
              className="fm-secondary"
              disabled={!make.link.includes("{n}")}
              onClick={() => {
                const i = value.length - 1,
                  old = value[i]!.text.trim();
                change(i, {
                  text: (old ? `${old}\n` : "") + pattern(make.link, make.from, make.to),
                });
              }}
            >
              Fill the last season
            </button>
          </div>
        </div>
      </details>
    </div>
  );
}

const pickOf = (r: { title: string; year: number; vj: string }, url: string): Pick => ({
  kind: "link",
  id: url,
  title: r.title || "Video link",
  note: [r.year || "", r.vj].filter(Boolean).join(" · "),
});

export function LinksPage({
  edit,
  vjs,
  refresh,
  notify,
  back,
}: {
  edit: Title | null;
  vjs: Vj[];
  refresh: () => Promise<void>;
  notify: Notify;
  back: () => void;
}) {
  const [tab, setTab] = useState<"movie" | "series" | "many">("movie");
  const [r, setR] = useState<Row>(emptyRow),
    [seasons, setSeasons] = useState<Season[]>([{ season: 1, start: 1, text: "" }]);
  const [rights, setRights] = useState(false),
    [featured, setFeatured] = useState(false),
    [busy, setBusy] = useState(false),
    [pick, setPick] = useState<Pick | null>(null),
    [twice, setTwice] = useState("");
  const cover = useRef<HTMLInputElement>(null);
  const set = (x: Partial<Row>) => setR((p) => ({ ...p, ...x }));
  const clear = () => {
    setR(emptyRow());
    setSeasons([{ season: 1, start: 1, text: "" }]);
    setFeatured(false);
    setTwice("");
  };
  useEffect(() => {
    clear();
    setRights(!!edit?.rights_confirmed);
    if (!edit) return;
    setFeatured(!!edit.featured);
    setR({
      ...emptyRow(),
      title: edit.title,
      year: edit.year,
      vj: edit.vj_name || "",
      genre: edit.genre,
      kind: edit.kind === "Series" ? "Series" : "Movie",
      videoUrl: edit.video_url,
      downloadUrl: edit.download_url,
      posterUrl: edit.poster_url,
      synopsis: edit.synopsis,
    });
    setTab(edit.kind === "Series" ? "series" : "movie");
    if (edit.episodes)
      api<{ episodes: Ep[] }>(`/api/studio/links?id=${edit.id}`)
        .then((d) => setSeasons(toSeasons(d.episodes)))
        .catch((e) => notify(err(e)));
  }, [edit]);
  const chooseLink = (videoUrl: string) => {
    const f = /^https?:\/\/\S+\.\S+/i.test(videoUrl) ? fromLink(videoUrl, vjs) : null;
    setR((p) => ({
      ...p,
      videoUrl,
      // What was typed already is never replaced.
      ...(f && !p.title
        ? { title: f.title, vj: p.vj || f.vj, year: p.year || f.year, genre: p.genre || f.genre }
        : {}),
    }));
  };
  async function putCover(f: File) {
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("file", f);
      const x = await fetch("/api/studio/poster", { method: "POST", body: fd }),
        d = (await x.json()) as { url?: string; error?: string };
      if (!x.ok || !d.url) throw Error(d.error || "Cover upload failed");
      set({ posterUrl: d.url });
    } catch (e) {
      notify(err(e));
    } finally {
      setBusy(false);
    }
  }
  async function save(publish: boolean, force = false) {
    setBusy(true);
    setTwice("");
    try {
      await api("/api/studio/links", {
        items: [
          {
            ...r,
            kind: tab === "series" ? "Series" : "Movie",
            featured,
            episodes: tab === "series" ? fromSeasons(seasons) : [],
            ...(edit
              ? {
                  id: edit.id,
                  minutes: edit.minutes,
                  rating: edit.rating,
                  language: edit.language,
                }
              : {}),
          },
        ],
        publish,
        force,
        rightsConfirmed: rights,
      });
      await refresh();
      notify(publish ? `“${r.title}” is live` : `“${r.title}” is saved as a draft`);
      if (edit) back();
      else {
        clear();
        scrollTo(0, 0);
      }
    } catch (e) {
      const m = err(e);
      if (/Already on the website/.test(m)) setTwice(m);
      else notify(m);
    } finally {
      setBusy(false);
    }
  }
  const series = tab === "series",
    ready = !!r.title && (series ? seasons.some((s) => s.text.trim()) : !!r.videoUrl);
  return (
    <>
      {pick && <ApiPlayer m={pick} close={() => setPick(null)} />}
      <Heading
        title={edit ? "Edit title" : "Add by link"}
        text={
          edit
            ? "Change the details or replace a link that stopped working."
            : "Paste a link, check the details, publish. No code and no upload."
        }
      >
        <button className="fm-secondary" onClick={back}>
          <ArrowLeft size={17} /> Back to my movies
        </button>
      </Heading>
      {!edit && (
        <div className="fs-seg">
          {(
            [
              ["movie", "One movie", Film],
              ["series", "A series", Tv],
              ["many", "Many at once", ClipboardPaste],
            ] as const
          ).map(([id, name, I]) => (
            <button key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>
              <I size={15} /> {name}
            </button>
          ))}
        </div>
      )}
      {tab === "many" ? (
        <Many vjs={vjs} refresh={refresh} notify={notify} play={setPick} back={back} />
      ) : (
        <div className="fm-editor-layout">
          <div className="fm-editor-main">
            {!series && (
              <section className="fm-panel fm-form-panel">
                <div className="fm-section-title">
                  <span className="fm-section-icon">
                    <Link2 size={21} />
                  </span>
                  <div>
                    <h2>Video link</h2>
                    <p>The title, VJ and year are read from the link when they are in it</p>
                  </div>
                </div>
                <div className="fs-form">
                  <Field label="Video link *">
                    <input
                      value={r.videoUrl}
                      spellCheck={false}
                      inputMode="url"
                      placeholder="https://…"
                      onChange={(e) => chooseLink(e.target.value.trim())}
                    />
                  </Field>
                  <Field label="Download link" hint="Only if it is different from the video link">
                    <input
                      value={r.downloadUrl}
                      spellCheck={false}
                      inputMode="url"
                      onChange={(e) => set({ downloadUrl: e.target.value.trim() })}
                    />
                  </Field>
                  <div className="fs-actions">
                    <button
                      className="fm-secondary"
                      disabled={!/^https:\/\//i.test(r.videoUrl)}
                      onClick={() => setPick(pickOf(r, r.videoUrl))}
                    >
                      <Eye size={16} /> Check that it plays
                    </button>
                  </div>
                </div>
              </section>
            )}
            <section className="fm-panel fm-form-panel">
              <div className="fm-section-title">
                <span className="fm-section-icon">
                  <Film size={21} />
                </span>
                <div>
                  <h2>{series ? "Series details" : "Movie details"}</h2>
                  <p>What customers will see</p>
                </div>
              </div>
              <div className="fm-form-grid">
                <Field label="Title *">
                  <input value={r.title} onChange={(e) => set({ title: e.target.value })} />
                </Field>
                <Field label="VJ" hint="A new name is added to the VJ list. Empty: not translated">
                  <input list="fs-vjs" value={r.vj} onChange={(e) => set({ vj: e.target.value })} />
                </Field>
                <datalist id="fs-vjs">
                  {vjs
                    .filter((v) => v.status === "active")
                    .map((v) => (
                      <option key={v.id} value={v.name} />
                    ))}
                </datalist>
                <Field label="Category">
                  <select value={r.genre} onChange={(e) => set({ genre: e.target.value })}>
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
                    value={r.year || ""}
                    onChange={(e) => set({ year: Number(e.target.value) })}
                  />
                </Field>
                <div className="fm-full-span">
                  <Field label="Description">
                    <textarea
                      rows={3}
                      value={r.synopsis}
                      onChange={(e) => set({ synopsis: e.target.value })}
                    />
                  </Field>
                </div>
              </div>
            </section>
            {series && (
              <section className="fm-panel fm-form-panel">
                <div className="fm-section-title">
                  <span className="fm-section-icon">
                    <Tv size={21} />
                  </span>
                  <div>
                    <h2>Episodes</h2>
                    <p>{num(fromSeasons(seasons).length)} episodes in this series</p>
                  </div>
                </div>
                <SeasonBoxes value={seasons} set={setSeasons} />
              </section>
            )}
            <section className="fm-panel fm-form-panel">
              <div className="fm-section-title">
                <span className="fm-section-icon">
                  <ImagePlus size={21} />
                </span>
                <div>
                  <h2>Cover photo</h2>
                  <p>Paste a picture link or upload one</p>
                </div>
              </div>
              <div className="fm-artwork-row">
                <button
                  className="fm-poster-preview"
                  aria-label="Upload cover"
                  onClick={() => cover.current?.click()}
                >
                  {r.posterUrl ? (
                    <img src={r.posterUrl} alt="Cover" referrerPolicy="no-referrer" />
                  ) : (
                    <>
                      <ImagePlus size={32} />
                      <span>Add cover</span>
                    </>
                  )}
                </button>
                <div className="fm-artwork-info">
                  <Field label="Cover link">
                    <input
                      value={r.posterUrl}
                      spellCheck={false}
                      placeholder="https://…"
                      onChange={(e) => set({ posterUrl: e.target.value.trim() })}
                    />
                  </Field>
                  <input
                    ref={cover}
                    type="file"
                    hidden
                    accept="image/jpeg,image/png,image/webp"
                    aria-label="Cover file"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      if (f) void putCover(f);
                    }}
                  />
                </div>
              </div>
            </section>
          </div>
          <aside className="fm-editor-aside">
            <section className="fm-panel fm-publish-card">
              <div className="fm-panel-heading">
                <div>
                  <h2>Publish</h2>
                  <p>Show it to customers</p>
                </div>
              </div>
              <label className="fm-checkbox">
                <input
                  type="checkbox"
                  checked={featured}
                  onChange={(e) => setFeatured(e.target.checked)}
                />
                <span>
                  <b>Feature this title</b>
                  <small>Put it first in “New on FreshFlix”</small>
                </span>
              </label>
              <Rights on={rights} set={setRights} />
              {twice && (
                <div className="fm-alert">
                  <div>
                    <b>{twice}</b>
                    <p>Add it only if this is another version.</p>
                  </div>
                  <button disabled={busy} onClick={() => void save(rights, true)}>
                    Add anyway
                  </button>
                </div>
              )}
              <div className="fm-publish-buttons">
                <button
                  className="fm-primary"
                  disabled={busy || !ready || !rights}
                  onClick={() => void save(true)}
                >
                  <Play size={16} /> {edit?.status === "published" ? "Save changes" : "Publish now"}
                </button>
                <button
                  className="fm-secondary"
                  disabled={busy || !ready}
                  onClick={() => void save(false)}
                >
                  <Check size={16} />{" "}
                  {edit?.status === "published" ? "Save and hide" : "Save as draft"}
                </button>
              </div>
            </section>
          </aside>
        </div>
      )}
    </>
  );
}
const Rights = ({ on, set }: { on: boolean; set: (v: boolean) => void }) => (
  <label className="fm-checkbox">
    <input type="checkbox" checked={on} onChange={(e) => set(e.target.checked)} />
    <span>
      <b>I confirm distribution rights</b>
      <small>For the film and for the VJ translation</small>
    </span>
  </label>
);

function Many({
  vjs,
  refresh,
  notify,
  play,
  back,
}: {
  vjs: Vj[];
  refresh: () => Promise<void>;
  notify: Notify;
  play: (p: Pick) => void;
  back: () => void;
}) {
  const [text, setText] = useState(""),
    [rows, setRows] = useState<(Row & { note?: string })[]>([]),
    [vj, setVj] = useState(""),
    [genre, setGenre] = useState(""),
    [rights, setRights] = useState(false),
    [busy, setBusy] = useState(""),
    [bad, setBad] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const read = (t: string) => {
    setBad("");
    try {
      const found = parsePaste(t, vjs);
      if (!found.length) setBad("No movies found. Put one movie on each line.");
      setRows(found);
    } catch (e) {
      setBad(err(e));
    }
  };
  const change = (i: number, x: Partial<Row>) =>
    setRows((p) => p.map((r, n) => (n === i ? { ...r, ...x } : r)));
  async function add(publish: boolean) {
    const all = rows.map((r) => ({ ...r, vj: r.vj || vj, genre: r.genre || genre })),
      left: typeof rows = [];
    let done = 0;
    try {
      // Sent in small groups, so one slow moment never loses the whole list.
      for (let i = 0; i < all.length; i += 50) {
        setBusy(`Adding ${num(Math.min(i + 50, all.length))} of ${num(all.length)}…`);
        const part = all.slice(i, i + 50);
        try {
          const d = await api<{ results: Result[] }>("/api/studio/links", {
            items: part,
            publish,
            rightsConfirmed: rights,
          });
          for (const x of d.results)
            if (x.ok) done++;
            else left.push({ ...rows[i + x.n]!, note: x.note });
        } catch (e) {
          left.push(...rows.slice(i, i + 50).map((r) => ({ ...r, note: err(e) })));
        }
      }
      await refresh();
      setRows(left);
      if (done) setText("");
      notify(
        `${num(done)} added${left.length ? `, ${num(left.length)} not added. The reason is on each one.` : ""}`,
      );
      if (!left.length) back();
    } finally {
      setBusy("");
    }
  }
  return (
    <>
      <section className="fm-panel fm-form-panel">
        <div className="fs-form">
          <Field label="Paste your movies, one on each line">
            <textarea
              rows={8}
              spellCheck={false}
              value={text}
              placeholder={
                "https://…/Movie Name by VJ Junior.mp4\nMovie Name | 2024 | VJ Emmy | Action | https://…mp4 | https://…cover.jpg"
              }
              onChange={(e) => setText(e.target.value)}
            />
          </Field>
          <p className="fs-note">
            Links alone work: the name, VJ and year are read from them. Rows copied from Excel or
            Google Sheets work too, in any order, and so does a block from the old list.
          </p>
          <div className="fs-actions">
            <button className="fm-primary" disabled={!text.trim()} onClick={() => read(text)}>
              Read the list
            </button>
            <button className="fm-secondary" onClick={() => file.current?.click()}>
              <FileUp size={16} /> Choose a file
            </button>
            <input
              ref={file}
              type="file"
              hidden
              accept=".csv,.txt,.tsv,.json"
              aria-label="List file"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (f)
                  void f.text().then((t) => {
                    setText(t.slice(0, 200_000));
                    read(t);
                  });
              }}
            />
          </div>
          {bad && (
            <p className="fs-error" role="alert">
              {bad}
            </p>
          )}
        </div>
      </section>
      {rows.length ? (
        <section className="fm-panel fm-form-panel" style={{ marginTop: 18 }}>
          <div className="fm-section-title">
            <div>
              <h2>
                {num(rows.length)} {rows.length === 1 ? "title" : "titles"} to add
              </h2>
              <p>Correct anything that is wrong. Nothing is on the website yet.</p>
            </div>
          </div>
          <div className="fm-form-grid" style={{ marginBottom: 16 }}>
            <Field label="VJ for lines without one">
              <select value={vj} onChange={(e) => setVj(e.target.value)}>
                <option value="">Not translated</option>
                {vjs
                  .filter((v) => v.status === "active")
                  .map((v) => (
                    <option key={v.id}>{v.name}</option>
                  ))}
              </select>
            </Field>
            <Field label="Category for lines without one">
              <select value={genre} onChange={(e) => setGenre(e.target.value)}>
                <option value="">Drama</option>
                {GENRES.map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </select>
            </Field>
          </div>
          <div className="fs-rows">
            {rows.slice(0, 200).map((r, i) => (
              <div className="fs-many" key={i}>
                <input
                  aria-label={`Title ${i + 1}`}
                  value={r.title}
                  onChange={(e) => change(i, { title: e.target.value })}
                />
                <input
                  aria-label={`VJ ${i + 1}`}
                  value={r.vj}
                  placeholder={vj || "No VJ"}
                  onChange={(e) => change(i, { vj: e.target.value })}
                />
                <input
                  aria-label={`Year ${i + 1}`}
                  inputMode="numeric"
                  value={r.year || ""}
                  placeholder="Year"
                  onChange={(e) => change(i, { year: Number(e.target.value) || 0 })}
                />
                <div className="fs-actions">
                  <button
                    className="fm-icon-button"
                    aria-label={`Play ${r.title}`}
                    disabled={!(r.videoUrl || r.episodes[0]?.url)}
                    onClick={() => play(pickOf(r, r.videoUrl || r.episodes[0]!.url))}
                  >
                    <Play size={16} />
                  </button>
                  <button
                    className="fm-icon-button"
                    aria-label={`Remove ${r.title}`}
                    onClick={() => setRows((p) => p.filter((_, n) => n !== i))}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
                <small className={r.note ? "fs-error" : ""}>
                  {r.note ||
                    (r.kind === "Series"
                      ? `Series, ${num(r.episodes.length)} episodes`
                      : r.videoUrl || "No video link")}
                </small>
              </div>
            ))}
          </div>
          {rows.length > 200 && (
            <p className="fs-note">And {num(rows.length - 200)} more, added together with these.</p>
          )}
          <Rights on={rights} set={setRights} />
          <div className="fs-actions" style={{ marginTop: 14 }}>
            <button
              className="fm-primary"
              disabled={!!busy || !rights}
              onClick={() => void add(true)}
            >
              {busy || `Publish ${num(rows.length)}`}
            </button>
            <button className="fm-secondary" disabled={!!busy} onClick={() => void add(false)}>
              Save as drafts
            </button>
          </div>
        </section>
      ) : (
        !bad && (
          <div style={{ marginTop: 18 }}>
            <Empty
              title="Your list appears here"
              description="You check every title before anything is published."
            />
          </div>
        )
      )}
    </>
  );
}
