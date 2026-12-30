import { useCallback, useEffect, useMemo, useState } from "react";
import { Eye, EyeOff, Film, Play, Search, Settings2, X } from "lucide-react";
import { api, num } from "./api";
import { ApiPlayer, type Pick } from "./ApiPlayer";
import type { Existing } from "./existing";
import { fromSeasons, SeasonBoxes, toSeasons } from "./Links";
import type { Ep } from "./paste";
import { linkKey } from "./site-key";
import { Empty, Field, Heading, type Notify } from "./ui";

type Change = { key: string; hidden: number; poster: string; video: string; episodes: Ep[] };
const err = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong");

/** The titles already on his website. His files stay as they are: every change here can be undone with one button. */
export function ExistingPage({
  rows,
  error,
  reload,
  notify,
  search,
}: {
  rows: Existing[] | null;
  error: string;
  reload: () => void;
  notify: Notify;
  search: string;
}) {
  const [q, setQ] = useState(search),
    [k, setK] = useState("all"),
    [page, setPage] = useState(1),
    [changes, setChanges] = useState<Map<string, Change>>(new Map()),
    [open, setOpen] = useState<Existing | null>(null),
    [pick, setPick] = useState<Pick | null>(null),
    [chosen, setChosen] = useState<Set<string>>(new Set()),
    [busy, setBusy] = useState(false);
  const load = useCallback(
    () =>
      api<{ changes: Change[] }>("/api/studio/site")
        .then((d) => setChanges(new Map(d.changes.map((c) => [c.key, c]))))
        .catch((e) => notify(err(e))),
    [],
  );
  useEffect(() => {
    void load();
  }, []);
  const changed = (r: Existing) => {
    const c = changes.get(r.key);
    return !!c?.poster || !!c?.episodes.length || !!(r.href && changes.get(linkKey(r.href))?.video);
  };
  const hidden = (r: Existing) => !!changes.get(r.key)?.hidden;
  const list = useMemo(
      () =>
        (rows || []).filter(
          (r) =>
            (k === "all" ||
              (k === "nocover"
                ? !r.cover && !changes.get(r.key)?.poster
                : k === "hidden"
                  ? hidden(r)
                  : k === "changed"
                    ? changed(r)
                    : r.kind === k)) &&
            `${r.title} ${r.vj}`.toLowerCase().includes(q.toLowerCase()),
        ),
      [rows, q, k, changes],
    ),
    show = list.slice((page - 1) * 50, page * 50);
  const send = async (b: Record<string, unknown>, ok: string) => {
    setBusy(true);
    try {
      await api("/api/studio/site", b);
      await load();
      setChosen(new Set());
      notify(ok);
      return true;
    } catch (e) {
      notify(err(e));
      return false;
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      {pick && <ApiPlayer m={pick} close={() => setPick(null)} />}
      {open && (
        <EditTitle
          r={open}
          change={changes.get(open.key)}
          link={(open.href && changes.get(linkKey(open.href))?.video) || ""}
          busy={busy}
          send={send}
          close={() => setOpen(null)}
          play={(url) =>
            setPick({ kind: "link", id: url, title: open.title, note: open.vj || "Not translated" })
          }
        />
      )}
      <Heading
        title="Already on website"
        text="Everything the website had before the Studio. Hide a title, fix its link or cover, or add episodes. The original list is never erased."
      />
      <section className="fm-panel">
        <div className="fm-controls">
          <div className="fm-search-input">
            <Search size={18} />
            <input
              aria-label="Search website movies"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder="Search title or VJ"
            />
          </div>
          <div className="fm-filter">
            <select
              aria-label="Type"
              value={k}
              onChange={(e) => {
                setK(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">All</option>
              <option value="Movie">Luganda movies</option>
              <option value="Non-translated">Non-translated</option>
              <option value="Series">Series</option>
              <option value="nocover">Missing cover</option>
              <option value="changed">Changed here</option>
              <option value="hidden">Hidden</option>
            </select>
          </div>
        </div>
        {!!chosen.size && (
          <div className="fs-bulk">
            <b>{num(chosen.size)} chosen</b>
            <button
              className="fm-secondary"
              disabled={busy}
              onClick={() =>
                void send({ keys: [...chosen], hidden: true }, "Hidden from customers")
              }
            >
              <EyeOff size={15} /> Hide
            </button>
            <button
              className="fm-secondary"
              disabled={busy}
              onClick={() => void send({ keys: [...chosen], hidden: false }, "Shown to customers")}
            >
              <Eye size={15} /> Show
            </button>
            <button className="fm-text-button" onClick={() => setChosen(new Set())}>
              Clear
            </button>
          </div>
        )}
        {error ? (
          <Empty
            title="Could not read the list"
            description={error}
            action={
              <button className="fm-secondary" onClick={reload}>
                Try again
              </button>
            }
          />
        ) : !rows ? (
          <div className="fm-loading">Reading the movie list…</div>
        ) : show.length ? (
          <>
            <div className="fm-table-scroll">
              <table className="fm-table">
                <thead>
                  <tr>
                    <th aria-label="Choose" />
                    <th>TITLE</th>
                    <th>VJ</th>
                    <th>YEAR</th>
                    <th>ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {show.map((r, i) => (
                    <tr
                      key={`${r.key}${r.href || ""}${i}`}
                      style={hidden(r) ? { opacity: 0.55 } : {}}
                    >
                      <td>
                        <input
                          type="checkbox"
                          aria-label={`Choose ${r.title}`}
                          checked={chosen.has(r.key)}
                          onChange={(e) => {
                            const next = new Set(chosen);
                            if (e.target.checked) next.add(r.key);
                            else next.delete(r.key);
                            if (next.size <= 200) setChosen(next);
                          }}
                        />
                      </td>
                      <td>
                        <button className="fm-title-cell" onClick={() => setOpen(r)}>
                          <span>
                            <strong>{r.title}</strong>
                            <small>
                              {r.kind}
                              {r.episodes ? `, ${r.episodes} episodes` : ""}
                              {hidden(r) ? " · Hidden" : ""}
                              {changed(r) ? " · Changed" : ""}
                            </small>
                          </span>
                        </button>
                      </td>
                      <td>{r.vj || <span className="fm-muted">None</span>}</td>
                      <td>{r.year || ""}</td>
                      <td>
                        <div className="fm-actions">
                          {r.href && (
                            <button
                              aria-label={`Play ${r.title}`}
                              title="Play"
                              onClick={() =>
                                setPick({
                                  kind: "link",
                                  id: changes.get(linkKey(r.href!))?.video || r.href!,
                                  title: r.title,
                                  note: [r.year, r.vj].filter(Boolean).join(" · "),
                                })
                              }
                            >
                              <Play size={17} />
                            </button>
                          )}
                          <button
                            aria-label={`Edit ${r.title}`}
                            title="Edit"
                            onClick={() => setOpen(r)}
                          >
                            <Settings2 size={17} />
                          </button>
                          <button
                            aria-label={`${hidden(r) ? "Show" : "Hide"} ${r.title}`}
                            title={hidden(r) ? "Show" : "Hide"}
                            disabled={busy}
                            onClick={() =>
                              void send(
                                { key: r.key, title: r.title, hidden: !hidden(r) },
                                hidden(r) ? "Shown to customers" : "Hidden from customers",
                              )
                            }
                          >
                            {hidden(r) ? <Eye size={17} /> : <EyeOff size={17} />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="fs-pager" style={{ paddingBottom: 18 }}>
              <button
                className="fm-secondary"
                disabled={page < 2}
                onClick={() => setPage(page - 1)}
              >
                Back
              </button>
              <span>
                {num(list.length)} titles · page {page} of {num(Math.ceil(list.length / 50))}
              </span>
              <button
                className="fm-secondary"
                disabled={page * 50 >= list.length}
                onClick={() => setPage(page + 1)}
              >
                Next
              </button>
            </div>
          </>
        ) : (
          <Empty title="No titles match" description="Try another search." />
        )}
      </section>
    </>
  );
}

function EditTitle({
  r,
  change,
  link,
  busy,
  send,
  close,
  play,
}: {
  r: Existing;
  change: Change | undefined;
  link: string;
  busy: boolean;
  send: (b: Record<string, unknown>, ok: string) => Promise<boolean>;
  close: () => void;
  play: (url: string) => void;
}) {
  const [video, setVideo] = useState(link),
    [poster, setPoster] = useState(change?.poster || ""),
    [seasons, setSeasons] = useState(
      change?.episodes.length
        ? toSeasons(change.episodes)
        : [{ season: 1, start: (r.episodes || 0) + 1, text: "" }],
    );
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === "Escape" && close();
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [close]);
  const save = async () => {
    if (r.href && video !== link)
      if (!(await send({ key: linkKey(r.href), title: r.title, video }, "Link saved"))) return;
    const next = fromSeasons(seasons),
      b: Record<string, unknown> = { key: r.key, title: r.title };
    if (poster !== (change?.poster || "")) b["poster"] = poster;
    if (r.kind === "Series" && JSON.stringify(next) !== JSON.stringify(change?.episodes || []))
      b["episodes"] = next;
    if ("poster" in b || "episodes" in b) if (!(await send(b, "Saved"))) return;
    close();
  };
  const any = !!change || !!link;
  return (
    <div
      className="fs-modal"
      style={{ zIndex: 150 }}
      role="dialog"
      aria-modal="true"
      aria-label={`Edit ${r.title}`}
    >
      <div>
        <header>
          <div>
            <h2>{r.title}</h2>
            <small>{[r.kind, r.year, r.vj].filter(Boolean).join(" · ")}</small>
          </div>
          <button aria-label="Close" onClick={close} autoFocus>
            <X size={20} />
          </button>
        </header>
        <div className="fm-artwork-row">
          <span className="fm-poster-preview">
            {poster || r.poster ? (
              <img src={poster || r.poster} alt="" referrerPolicy="no-referrer" />
            ) : (
              <Film size={30} />
            )}
          </span>
          <div className="fm-artwork-info fs-form">
            <Field label="New cover link" hint="Leave empty to keep the present cover">
              <input
                value={poster}
                spellCheck={false}
                placeholder="https://…"
                onChange={(e) => setPoster(e.target.value.trim())}
              />
            </Field>
            {r.href && (
              <Field label="New video link" hint="Use this when the old link stopped working">
                <input
                  value={video}
                  spellCheck={false}
                  placeholder="https://…"
                  onChange={(e) => setVideo(e.target.value.trim())}
                />
              </Field>
            )}
          </div>
        </div>
        {r.href && (
          <div className="fs-actions">
            <button className="fm-secondary" onClick={() => play(r.href!)}>
              <Play size={15} /> Play old link
            </button>
            {/^https:\/\//.test(video) && (
              <button className="fm-secondary" onClick={() => play(video)}>
                <Play size={15} /> Play new link
              </button>
            )}
          </div>
        )}
        {r.kind === "Series" && (
          <>
            <p className="fs-note">
              Add new episodes, or replace a broken one by using its season and number. It has{" "}
              {num(r.episodes || 0)} episodes now.
            </p>
            <SeasonBoxes value={seasons} set={setSeasons} />
          </>
        )}
        <div className="fs-actions">
          <button className="fm-primary" disabled={busy} onClick={() => void save()}>
            Save
          </button>
          {any && (
            <button
              className="fm-secondary"
              disabled={busy}
              onClick={() =>
                void send(
                  {
                    action: "reset",
                    keys: [r.key, ...(r.href ? [linkKey(r.href)] : [])],
                    title: r.title,
                  },
                  "Back to how it was",
                ).then((ok) => ok && close())
              }
            >
              Undo all changes
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
