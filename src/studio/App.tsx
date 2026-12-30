import "./studio.css";
import "./fresh.css";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  Activity,
  Clapperboard,
  CloudUpload,
  Download,
  Eye,
  Film,
  HardDrive,
  History,
  House,
  KeyRound,
  LayoutDashboard,
  Library,
  Link2,
  LogOut,
  Menu,
  Mic,
  MousePointerClick,
  Play,
  Plug,
  Plus,
  Search,
  Settings2,
  Trash2,
  TriangleAlert,
  Users,
} from "lucide-react";
import { api, date, num, size, time } from "./api";
import { ApiPlayer, startDownload, type Pick } from "./ApiPlayer";
import { loadExisting, type Existing } from "./existing";
import { ExistingPage } from "./ExistingPage";
import { LinksPage } from "./Links";
import { FrontPage, HistoryPage, LogRows } from "./Manage";
import { TrafficPage } from "./Traffic";
import { blank, JobBar, toForm, UploadPage, useUploader, type Form } from "./Upload";
import { Empty, Field, Heading, Status, type Notify, type Title, type Vj } from "./ui";

type Me = { id: string; email: string; name: string; role: "owner" | "manager" };
type Sync = {
  status: string;
  mode: string;
  imported: number;
  total: number | null;
  lastError: string;
  lastCheck: number;
};
type Over = {
  own: { total: number; published: number; bytes: number };
  api: {
    total: number;
    hidden: number;
    series: number;
    connected: boolean;
    own: boolean;
    shown: boolean;
    sync: Sync;
  };
  attention: { fails: { movie: string; n: number }[]; drafts: number; covers: number };
  changes: { hidden: number; total: number };
  today: { visitors: number; views: number; plays: number; links: number; fails: number };
  existing: {
    movies: number;
    nonTranslated: number;
    series: number;
    episodes: number;
    at: number;
  } | null;
  activity: { actor: string; action: string; detail: string; created_at: number }[];
};
type Tab =
  | "front"
  | "history"
  | "links"
  | "home"
  | "movies"
  | "upload"
  | "api"
  | "existing"
  | "vjs"
  | "traffic"
  | "team"
  | "settings";
const PAGES: { id: Tab; name: string; group: string; icon: typeof Film }[] = [
  { id: "home", name: "Dashboard", group: "", icon: LayoutDashboard },
  { id: "traffic", name: "Traffic", group: "", icon: Activity },
  { id: "links", name: "Add by link", group: "Movies", icon: Link2 },
  { id: "upload", name: "Upload a movie", group: "Movies", icon: CloudUpload },
  { id: "movies", name: "My movies", group: "Movies", icon: Clapperboard },
  { id: "api", name: "API movies", group: "Movies", icon: Plug },
  { id: "existing", name: "Already on website", group: "Movies", icon: Library },
  { id: "vjs", name: "VJs", group: "Movies", icon: Mic },
  { id: "front", name: "Front page", group: "Manage", icon: House },
  { id: "team", name: "Admins", group: "Manage", icon: Users },
  { id: "history", name: "History", group: "Manage", icon: History },
  { id: "settings", name: "Settings", group: "Manage", icon: Settings2 },
];
const err = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong");

function Login({ done }: { done: (m: Me) => void }) {
  const [token] = useState(() => /^#invite=([\w-]{20,100})$/.exec(location.hash)?.[1] || ""),
    [inv, setInv] = useState<{ email: string; name: string } | null>(null);
  const [email, setEmail] = useState(""),
    [name, setName] = useState(""),
    [pass, setPass] = useState(""),
    [again, setAgain] = useState(""),
    [msg, setMsg] = useState(""),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    if (token)
      api<{ email: string; name: string }>("/api/studio/auth/invite", { token })
        .then((i) => {
          setInv(i);
          setName(i.name);
        })
        .catch((e) => setMsg(err(e)));
  }, [token]);
  async function go(e: FormEvent) {
    e.preventDefault();
    setMsg("");
    if (inv && pass !== again) {
      setMsg("The two passwords are not the same.");
      return;
    }
    setBusy(true);
    try {
      const r = inv
        ? await api<{ manager: Me }>("/api/studio/auth/accept", { token, name, password: pass })
        : await api<{ manager: Me }>("/api/studio/auth/login", { email, password: pass });
      history.replaceState(history.state, "", "/studio");
      done(r.manager);
    } catch (x) {
      setMsg(err(x));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="fm-studio">
      <div className="fs-login">
        <form onSubmit={go}>
          <div className="fs-logo">
            <img src="/freshflix/icon-192.png" alt="" />
            <div>
              <b>Fresh TV</b>
              <small>MANAGEMENT STUDIO</small>
            </div>
          </div>
          <div>
            <h2>{inv ? "Create your password" : "Sign in"}</h2>
            <p>{inv ? `You are joining as ${inv.email}` : "For Studio admins only"}</p>
          </div>
          {inv ? (
            <Field label="Your name">
              <input autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
          ) : (
            <Field label="Email">
              <input
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>
          )}
          <Field
            label="Password"
            hint={inv ? "At least 12 characters. A short sentence is easy to remember." : undefined}
          >
            <input
              type="password"
              autoComplete={inv ? "new-password" : "current-password"}
              required
              value={pass}
              onChange={(e) => setPass(e.target.value)}
            />
          </Field>
          {inv && (
            <Field label="Password again">
              <input
                type="password"
                autoComplete="new-password"
                required
                value={again}
                onChange={(e) => setAgain(e.target.value)}
              />
            </Field>
          )}
          {msg && (
            <p className="fs-error" role="alert">
              {msg}
            </p>
          )}
          <button className="fm-primary" disabled={busy}>
            {busy ? "Please wait…" : inv ? "Create password and enter" : "Sign in"}
          </button>
        </form>
      </div>
    </div>
  );
}

const ACTIONS: Record<string, string> = {
  uploaded_movie: "uploaded a video",
  created_movie: "added a movie",
  updated_movie: "edited a movie",
  published: "published",
  unpublished: "unpublished",
  deleted_draft: "deleted a draft",
  uploaded_cover: "added a cover",
  invited: "invited",
  removed_person: "removed an admin",
  joined_studio: "joined the Studio",
  added_vj: "added a VJ",
  api_movies_shown: "showed API movies",
  api_movies_hidden: "hid API movies",
  changed_role: "changed a role",
  added_by_link: "published by link",
  saved_by_link: "saved a draft by link",
  hid_title: "hid a website title",
  showed_title: "showed a website title",
  changed_title: "changed a website title",
  restored_title: "undid changes to a website title",
  hid_shelf: "hid a front page shelf",
  showed_shelf: "showed a front page shelf",
  connected_api: "connected their Reelplexi key",
  disconnected_api: "removed their Reelplexi key",
  changed_api_order: "changed how old movies behave",
};
function Home({ o, go, find }: { o: Over; go: (t: Tab) => void; find: (title: string) => void }) {
  const x = o.existing;
  return (
    <>
      <Heading title="Dashboard" text="All movies and today’s traffic in one place.">
        <button className="fm-primary" onClick={() => go("links")}>
          <Link2 size={18} /> Add by link
        </button>
        <button className="fm-secondary" onClick={() => go("upload")}>
          <CloudUpload size={18} /> Upload
        </button>
      </Heading>
      <h2 className="fs-h">Movies</h2>
      <div className="fs-cards">
        <button className="fs-card" onClick={() => go("existing")}>
          <span>
            <Library size={17} /> Already on website
          </span>
          <strong>{x ? num(x.movies + x.nonTranslated) : "…"}</strong>
          <small>
            {x
              ? `movies, plus ${num(x.series)} series with ${num(x.episodes)} episodes${o.changes.hidden ? `. ${num(o.changes.hidden)} hidden` : ""}`
              : "Counting the list"}
          </small>
        </button>
        <button className="fs-card" onClick={() => go("movies")}>
          <span>
            <Clapperboard size={17} /> Added here
          </span>
          <strong>{num(o.own.total)}</strong>
          <small>
            {num(o.own.published)} live, {num(o.own.total - o.own.published)} drafts
          </small>
        </button>
        <button className="fs-card" onClick={() => go("api")}>
          <span>
            <Plug size={17} /> From the API
          </span>
          <strong>{num(o.api.total)}</strong>
          <small>
            {!o.api.connected
              ? "Not connected yet"
              : `movies, plus ${num(o.api.series)} series. ${o.api.shown ? "Shown to customers" : "Hidden from customers"}`}
          </small>
        </button>
        <div className="fs-card">
          <span>
            <HardDrive size={17} /> Movie storage used
          </span>
          <strong>{size(o.own.bytes)}</strong>
          <small>Only movies uploaded here</small>
        </div>
      </div>
      <h2 className="fs-h">Today</h2>
      <div className="fs-cards">
        {(
          [
            [Eye, "Visitors", o.today.visitors, `${num(o.today.views)} pages opened`],
            [Play, "Movies played", o.today.plays, "On the website"],
            [MousePointerClick, "Links opened", o.today.links, "Including downloads"],
            [
              TriangleAlert,
              "Failed plays",
              o.today.fails,
              o.today.fails ? "See which ones in Traffic" : "No problems reported",
            ],
          ] as [typeof Eye, string, number, string][]
        ).map(([I, t, v, s]) => (
          <button className="fs-card" key={t} onClick={() => go("traffic")}>
            <span>
              <I size={17} /> {t}
            </span>
            <strong>{num(v)}</strong>
            <small>{s}</small>
          </button>
        ))}
      </div>
      {(!!o.attention.fails.length || !!o.attention.drafts || !!o.attention.covers) && (
        <div className="fs-box" style={{ marginBottom: 18 }}>
          <h2>Needs your attention</h2>
          <p>Small things to fix</p>
          <div className="fs-rows">
            {o.attention.fails.map((f) => (
              <div className="fs-row" key={f.movie}>
                <div>
                  <b>{f.movie}</b>
                  <small>
                    Did not play {num(f.n)} {f.n === 1 ? "time" : "times"} in the last 7 days
                  </small>
                </div>
                <button className="fm-secondary" onClick={() => find(f.movie)}>
                  Fix
                </button>
              </div>
            ))}
            {!!o.attention.drafts && (
              <div className="fs-row">
                <div>
                  <b>
                    {num(o.attention.drafts)} {o.attention.drafts === 1 ? "draft" : "drafts"} not
                    published
                  </b>
                  <small>Customers do not see drafts</small>
                </div>
                <button className="fm-secondary" onClick={() => go("movies")}>
                  Open
                </button>
              </div>
            )}
            {!!o.attention.covers && (
              <div className="fs-row">
                <div>
                  <b>{num(o.attention.covers)} without a cover</b>
                  <small>A cover makes more people open the movie</small>
                </div>
                <button className="fm-secondary" onClick={() => go("movies")}>
                  Open
                </button>
              </div>
            )}
          </div>
        </div>
      )}
      <div className="fs-box">
        <h2>Latest changes</h2>
        <p>What admins did in the Studio</p>
        {o.activity.length ? (
          <>
            <LogRows rows={o.activity} words={ACTIONS} />
            <button
              className="fm-text-button"
              style={{ marginTop: 12 }}
              onClick={() => go("history")}
            >
              See everything
            </button>
          </>
        ) : (
          <p className="fs-note">Nothing yet.</p>
        )}
      </div>
    </>
  );
}

const playable = (t: Title) => !!(t.video_uid || t.video_url || t.episodes);
function Movies({
  titles,
  edit,
  refresh,
  notify,
  add,
}: {
  titles: Title[];
  edit: (t: Title) => void;
  refresh: () => Promise<void>;
  notify: Notify;
  add: () => void;
}) {
  const [q, setQ] = useState(""),
    [f, setF] = useState("all"),
    [pick, setPick] = useState<Pick | null>(null),
    [chosen, setChosen] = useState<Set<string>>(new Set()),
    [busy, setBusy] = useState(false),
    [max, setMax] = useState(100),
    rows = titles.filter(
      (t) =>
        (f === "all" ||
          t.status === f ||
          (f === "nocover" && !t.poster_url) ||
          (f === "novideo" && !playable(t))) &&
        `${t.title} ${t.vj_name || ""} ${t.genre}`.toLowerCase().includes(q.toLowerCase()),
    );
  const act = async (fn: () => Promise<unknown>, ok: string) => {
    try {
      await fn();
      notify(ok);
      await refresh();
    } catch (e) {
      notify(err(e));
    }
  };
  const own = (t: Title): Pick => {
    const x = { title: t.title, note: [t.year, t.vj_name].filter(Boolean).join(" · ") };
    return t.video_uid
      ? { ...x, kind: "upload", id: t.id, file: t.source_file }
      : { ...x, kind: "link", id: t.video_url };
  };
  // One after another, so a problem with one title does not stop the others.
  const bulk = async (what: "publish" | "unpublish" | "delete") => {
    const list = titles.filter((t) => chosen.has(t.id));
    if (
      what === "delete" &&
      !confirm(`Delete ${list.length} titles and their videos? This cannot be undone.`)
    )
      return;
    setBusy(true);
    let done = 0,
      why = "";
    for (const t of list)
      try {
        if (what === "delete") await api(`/api/studio/titles?id=${t.id}`, undefined, "DELETE");
        else await api("/api/studio/publish", { id: t.id, action: what });
        done++;
      } catch (e) {
        why = `${t.title}: ${err(e)}`;
      }
    await refresh();
    setChosen(new Set());
    setBusy(false);
    notify(`${num(done)} done${why ? `. ${num(list.length - done)} not done. ${why}` : ""}`);
  };
  const download = () => {
    const cell = (v: unknown) =>
      `"${String(v ?? "")
        .replace(/^[=+@-]/, "'$&")
        .replaceAll('"', '""')}"`;
    const csv = [
      "Title,Year,VJ,Category,Type,Status,Video link,Download link,Cover,Description",
      ...rows.map((t) =>
        [
          t.title,
          t.year,
          t.vj_name,
          t.genre,
          t.kind,
          t.status === "published" ? "Live" : "Draft",
          t.video_url,
          t.download_url,
          t.poster_url,
          t.synopsis,
        ]
          .map(cell)
          .join(","),
      ),
    ].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv" }));
    a.download = "fresh-tv-movies.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  return (
    <>
      {pick && <ApiPlayer m={pick} close={() => setPick(null)} />}
      <Heading
        title="My movies"
        text="Movies and series added in this Studio, by link or by upload."
      >
        <button className="fm-primary" onClick={add}>
          <Plus size={18} /> Add by link
        </button>
        {!!rows.length && (
          <button className="fm-secondary" onClick={download}>
            <Download size={17} /> Save as a sheet
          </button>
        )}
      </Heading>
      <section className="fm-panel">
        <div className="fm-controls">
          <div className="fm-search-input">
            <Search size={18} />
            <input
              aria-label="Search movies"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search title, VJ or category"
            />
          </div>
          <div className="fm-filter">
            <select aria-label="Status" value={f} onChange={(e) => setF(e.target.value)}>
              <option value="all">All</option>
              <option value="published">Live</option>
              <option value="draft">Drafts</option>
              <option value="nocover">Without a cover</option>
              <option value="novideo">Without a video</option>
            </select>
          </div>
        </div>
        {!!chosen.size && (
          <div className="fs-bulk">
            <b>{num(chosen.size)} chosen</b>
            <button className="fm-secondary" disabled={busy} onClick={() => void bulk("publish")}>
              Publish
            </button>
            <button className="fm-secondary" disabled={busy} onClick={() => void bulk("unpublish")}>
              Unpublish
            </button>
            <button
              className="fm-text-button fm-text-danger"
              disabled={busy}
              onClick={() => void bulk("delete")}
            >
              Delete drafts
            </button>
            <button className="fm-text-button" onClick={() => setChosen(new Set())}>
              Clear
            </button>
          </div>
        )}
        {rows.length ? (
          <div className="fm-table-scroll">
            <table className="fm-table fm-library-table">
              <thead>
                <tr>
                  <th>
                    <input
                      type="checkbox"
                      aria-label="Choose all"
                      checked={!!rows.length && rows.every((t) => chosen.has(t.id))}
                      onChange={(e) =>
                        setChosen(new Set(e.target.checked ? rows.map((t) => t.id) : []))
                      }
                    />
                  </th>
                  <th>MOVIE</th>
                  <th>VJ</th>
                  <th>STATUS</th>
                  <th>VIDEO</th>
                  <th>ADDED</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {rows.slice(0, max).map((t) => (
                  <tr key={t.id}>
                    <td>
                      <input
                        type="checkbox"
                        aria-label={`Choose ${t.title}`}
                        checked={chosen.has(t.id)}
                        onChange={(e) => {
                          const next = new Set(chosen);
                          if (e.target.checked) next.add(t.id);
                          else next.delete(t.id);
                          setChosen(next);
                        }}
                      />
                    </td>
                    <td>
                      <button className="fm-title-cell" onClick={() => edit(t)}>
                        <span className="fm-mini-poster">
                          {t.poster_url ? (
                            <img
                              src={t.poster_url}
                              alt=""
                              loading="lazy"
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            <Film size={18} />
                          )}
                        </span>
                        <span>
                          <strong>{t.title}</strong>
                          <small>
                            {t.genre} · {t.year}
                          </small>
                        </span>
                      </button>
                    </td>
                    <td>{t.vj_name || <span className="fm-muted">None</span>}</td>
                    <td>
                      <Status status={t.status} />
                    </td>
                    <td>
                      {t.video_uid ? (
                        size(t.file_bytes)
                      ) : t.episodes ? (
                        `${num(t.episodes)} episodes`
                      ) : t.video_url ? (
                        "Link"
                      ) : (
                        <span className="fm-muted">No video</span>
                      )}
                    </td>
                    <td>{date(t.created_at)}</td>
                    <td>
                      <div className="fm-actions">
                        {!!(t.video_uid || t.video_url) && (
                          <>
                            <button
                              aria-label={`Play ${t.title}`}
                              title="Play"
                              onClick={() => setPick(own(t))}
                            >
                              <Play size={17} />
                            </button>
                            <button
                              aria-label={`Download ${t.title}`}
                              title="Download"
                              onClick={() => void startDownload(own(t))}
                            >
                              <Download size={17} />
                            </button>
                          </>
                        )}
                        <button aria-label={`Edit ${t.title}`} title="Edit" onClick={() => edit(t)}>
                          <Settings2 size={17} />
                        </button>
                        {t.status !== "published" && (
                          <button
                            aria-label={`Delete ${t.title}`}
                            title="Delete draft"
                            className="fm-danger-icon"
                            onClick={() => {
                              if (
                                confirm(`Delete “${t.title}” and its video? This cannot be undone.`)
                              )
                                void act(
                                  () => api(`/api/studio/titles?id=${t.id}`, undefined, "DELETE"),
                                  "Draft deleted",
                                );
                            }}
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {rows.length > max && (
              <div className="fs-pager" style={{ paddingBottom: 18 }}>
                <button className="fm-secondary" onClick={() => setMax(max + 200)}>
                  Show more ({num(rows.length - max)} left)
                </button>
              </div>
            )}
          </div>
        ) : (
          <Empty
            title={titles.length ? "No movies match" : "Nothing added yet"}
            description={
              titles.length ? "Try another search." : "Add the first movie by pasting its link."
            }
            action={
              <button className="fm-primary" onClick={add}>
                <Plus size={16} /> Add by link
              </button>
            }
          />
        )}
      </section>
    </>
  );
}

function KeyBox({
  d,
  owner,
  busy,
  act,
}: {
  d: ApiList;
  owner: boolean;
  busy: boolean;
  act: (b: Record<string, unknown>, ok: string) => Promise<boolean>;
}) {
  const [key, setKey] = useState(""),
    [player, setPlayer] = useState(""),
    [open, setOpen] = useState(false),
    [saving, setSaving] = useState(false),
    [bad, setBad] = useState("");
  return (
    <div className="fs-box" style={{ marginBottom: 18 }}>
      <h2>{d.own ? "Your Reelplexi is connected" : "Connect your Reelplexi"}</h2>
      {d.own ? (
        <p>
          Key ending in {d.own.end}, added {date(d.own.at)}.{" "}
          {d.own.player ? "Player key added." : "No player key yet."}
        </p>
      ) : (
        <p>
          Buy a Reelplexi package, then paste your key here. All movies and series are pulled
          automatically.
        </p>
      )}
      {!owner ? (
        <p className="fs-note">Only an owner can add the key.</p>
      ) : d.own && !open ? (
        <div className="fs-actions">
          <button className="fm-secondary" onClick={() => setOpen(true)}>
            <KeyRound size={16} /> Change key
          </button>
          <button
            className="fm-text-button fm-text-danger"
            disabled={busy}
            onClick={() => {
              if (confirm("Remove your key? API movies are hidden from customers at once."))
                void act({ action: "disconnect" }, "Key removed");
            }}
          >
            Remove key
          </button>
        </div>
      ) : (
        <form
          className="fs-form"
          autoComplete="off"
          onSubmit={(e) => {
            e.preventDefault();
            setBad("");
            setSaving(true);
            api("/api/studio/api-movies", {
              action: "connect",
              key: key.trim(),
              player: player.trim(),
            })
              .then(async () => {
                setKey("");
                setPlayer("");
                setOpen(false);
                await act({ action: "start" }, "Connected. Movies are being pulled now.");
              })
              .catch((x) => setBad(err(x)))
              .finally(() => setSaving(false));
          }}
        >
          <div>
            <p className="fs-note">
              1. In Reelplexi, set this as the allowed website for each key:
            </p>
            <code className="fs-code">{d.site}</code>
          </div>
          <Field label="2. API key">
            <input
              type="password"
              autoComplete="off"
              required
              value={key}
              onChange={(e) => setKey(e.target.value)}
            />
          </Field>
          <Field
            label="3. Player key"
            hint="A second key, only for playing. It must be different from the API key"
          >
            <input
              type="password"
              autoComplete="off"
              value={player}
              onChange={(e) => setPlayer(e.target.value)}
            />
          </Field>
          {bad && (
            <p className="fs-error" role="alert">
              {bad}
            </p>
          )}
          <div className="fs-actions">
            <button className="fm-primary" disabled={saving || busy || !key.trim() || !d.canSave}>
              {saving ? "Checking the key…" : "Connect and pull everything"}
            </button>
            {open && (
              <button type="button" className="fm-secondary" onClick={() => setOpen(false)}>
                Cancel
              </button>
            )}
          </div>
          <p className="fs-note">
            The key is stored locked. After saving, nobody can read it here again.
          </p>
        </form>
      )}
    </div>
  );
}
type ApiList = {
  connected: boolean;
  own: { at: number; by: string; end: string; player: boolean } | null;
  canSave: boolean;
  site: string;
  old: "copies" | "all" | "none";
  shown: boolean;
  sync: Sync;
  seriesSync: Sync;
  found: number;
  page: number;
  movies: {
    id: string;
    title: string;
    year: number | null;
    vj: string;
    poster_url: string;
    hidden: number;
    on_site: number;
  }[];
};
function ApiMovies({
  me,
  notify,
  refresh,
}: {
  me: Me;
  notify: Notify;
  refresh: () => Promise<void>;
}) {
  const [d, setD] = useState<ApiList | null>(null),
    [q, setQ] = useState(""),
    [page, setPage] = useState(1),
    [kind, setKind] = useState<"movies" | "series">("movies"),
    [checks, setChecks] = useState<{ name: string; ok: boolean; note: string }[] | null>(null),
    [pick, setPick] = useState<Pick | null>(null),
    [busy, setBusy] = useState(false);
  const load = useCallback(
    () =>
      api<ApiList>(`/api/studio/api-movies?kind=${kind}&page=${page}&q=${encodeURIComponent(q)}`)
        .then(setD)
        .catch((e) => notify(err(e))),
    [page, q, kind],
  );
  useEffect(() => {
    const t = setTimeout(load, q ? 300 : 0);
    return () => clearTimeout(t);
  }, [load]);
  const importing = d?.sync.status === "running" || d?.seriesSync.status === "running";
  useEffect(() => {
    if (!importing) return;
    // Asking for the overview is also what keeps the import moving while this page is open.
    const t = setInterval(() => void refresh().then(load), 10000);
    return () => clearInterval(t);
  }, [importing, load]);
  const test = async () => {
    setBusy(true);
    try {
      setChecks(
        (
          await api<{ checks: { name: string; ok: boolean; note: string }[] }>(
            "/api/studio/api-movies",
            { action: "test" },
          )
        ).checks,
      );
    } catch (e) {
      notify(err(e));
    } finally {
      setBusy(false);
    }
  };
  const act = async (b: Record<string, unknown>, ok: string) => {
    setBusy(true);
    try {
      await api("/api/studio/api-movies", b);
      if (ok) notify(ok);
      await load();
      await refresh();
      return true;
    } catch (e) {
      notify(err(e));
      return false;
    } finally {
      setBusy(false);
    }
  };
  if (!d) return <div className="fm-loading">Loading…</div>;
  const words: Record<string, string> = {
    idle: "Not imported yet",
    running: "Importing now",
    paused: "Paused",
    completed: "All imported. New ones are checked every 6 hours",
    error: "Stopped. It tries again every 15 minutes",
  };
  const parts = [
      { name: "Movies", s: d.sync },
      { name: "Series", s: d.seriesSync },
    ],
    done = parts.every((x) => x.s.status === "completed"),
    started = parts.some((x) => x.s.status !== "idle");
  return (
    <>
      <Heading
        title="API movies"
        text="Movies and series that come from Reelplexi. They are kept apart from uploaded movies."
      />
      {pick && <ApiPlayer m={pick} close={() => setPick(null)} />}
      <KeyBox d={d} owner={me.role === "owner"} busy={busy} act={act} />
      <div className="fs-two">
        <div className="fs-box">
          <h2>{d.connected ? "Pulling movies" : "Nothing is being pulled yet"}</h2>
          {!d.connected && <p>It starts by itself as soon as the Reelplexi key is saved.</p>}
          {d.connected && (
            <>
              {parts.map(({ name, s }) => (
                <div key={name}>
                  <p>
                    <b>{name}:</b> {words[s.status]}
                  </p>
                  {s.status !== "idle" && (
                    <p className="fs-note">
                      {num(s.imported)} imported{s.total ? ` of about ${num(s.total)}` : ""}
                    </p>
                  )}
                  {s.status === "running" && !!s.total && (
                    <div className="fs-sync">
                      <div style={{ width: `${Math.min(100, (s.imported / s.total) * 100)}%` }} />
                    </div>
                  )}
                  {s.lastError && <p className="fs-error">{s.lastError}</p>}
                </div>
              ))}
              {me.role === "owner" && (
                <div className="fs-actions">
                  <button className="fm-secondary" disabled={busy} onClick={() => void test()}>
                    Test connection
                  </button>
                  {importing ? (
                    <button
                      className="fm-secondary"
                      disabled={busy}
                      onClick={() => void act({ action: "pause" }, "Import paused")}
                    >
                      Pause
                    </button>
                  ) : (
                    !done && (
                      <button
                        className="fm-primary"
                        disabled={busy}
                        onClick={() =>
                          void act({ action: "start" }, "Import started. You can close this page.")
                        }
                      >
                        {started ? "Continue import" : "Import everything"}
                      </button>
                    )
                  )}
                </div>
              )}
              {checks && (
                <ul className="fs-checks">
                  {checks.map((c) => (
                    <li key={c.name} className={c.ok ? "" : "fs-error"}>
                      <b>
                        {c.ok ? "✓" : "✗"} {c.name}
                      </b>{" "}
                      {c.note}
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
        <div className="fs-box">
          <h2>Show to customers</h2>
          <p>
            {d.shown
              ? "On. API movies and series are on the website and lead every list."
              : "Off. Only admins see API movies and series, here in the Studio."}
          </p>
          {me.role === "owner" ? (
            <>
              <button
                className={d.shown ? "fm-secondary" : "fm-primary"}
                disabled={busy || (!d.shown && (!d.own || !done))}
                onClick={() =>
                  void act(
                    { action: "public", on: !d.shown },
                    d.shown ? "API movies are hidden" : "API movies are on the website",
                  )
                }
              >
                {d.shown ? "Switch off" : "Switch on"}
              </button>
              {!d.shown && (!d.own || !done) && (
                <p className="fs-note" style={{ marginTop: 10 }}>
                  {d.own
                    ? "Opens when all movies and series are pulled."
                    : "Opens after your own Reelplexi key is added and everything is pulled."}
                </p>
              )}
            </>
          ) : (
            <p className="fs-note">Only an owner can switch this.</p>
          )}
        </div>
        <div className="fs-box">
          <h2>When API movies are on, old movies…</h2>
          <div className="fs-choice">
            {(
              [
                [
                  "copies",
                  "Make way for the API",
                  "API movies come first. An old copy of the same movie and VJ steps out; all other old movies follow behind.",
                ],
                ["all", "Leave completely", "Customers see only API movies and movies added here."],
                [
                  "none",
                  "All stay",
                  "Every old movie stays. The API adds only movies the website does not have.",
                ],
              ] as const
            ).map(([id, name, text]) => (
              <label key={id}>
                <input
                  type="radio"
                  name="old"
                  checked={d.old === id}
                  disabled={busy || me.role !== "owner"}
                  onChange={() => void act({ action: "old", mode: id }, "Saved")}
                />
                <span>
                  <b>{name}</b>
                  <small>{text}</small>
                </span>
              </label>
            ))}
          </div>
          <p className="fs-note">
            Nothing is erased. Switch the API off and every old movie is back.
          </p>
        </div>
      </div>
      <section className="fm-panel" style={{ padding: 20 }}>
        <div className="fs-actions" style={{ marginBottom: 14 }}>
          {(["movies", "series"] as const).map((k) => (
            <button
              key={k}
              className={kind === k ? "fm-primary" : "fm-secondary"}
              aria-pressed={kind === k}
              onClick={() => {
                setKind(k);
                setPage(1);
              }}
            >
              {k === "movies" ? "Movies" : "Series"}
            </button>
          ))}
        </div>
        <div className="fm-search-input" style={{ marginBottom: 16 }}>
          <Search size={18} />
          <input
            aria-label="Search API movies"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Search title or VJ"
          />
        </div>
        {d.movies.length ? (
          <>
            <p className="fs-note" style={{ marginBottom: 14 }}>
              {num(d.found)} {kind}
            </p>
            <div className="fs-grid">
              {d.movies.map((m) => (
                <div key={m.id} className={`fs-tile ${m.hidden ? "off" : ""}`}>
                  {m.poster_url ? (
                    <img src={m.poster_url} alt="" loading="lazy" referrerPolicy="no-referrer" />
                  ) : (
                    <div className="ph">
                      <Film />
                    </div>
                  )}
                  <b>{m.title}</b>
                  <small>
                    {[m.year, m.vj, m.on_site ? "Also in the old list" : ""]
                      .filter(Boolean)
                      .join(" · ")}
                  </small>
                  <div className="fs-tile-row">
                    <button
                      className="go"
                      aria-label={`Play ${m.title}`}
                      onClick={() =>
                        setPick({
                          kind,
                          id: m.id,
                          title: m.title,
                          note: [m.year, m.vj].filter(Boolean).join(" · "),
                        })
                      }
                    >
                      <Play size={14} /> {kind === "series" ? "Episodes" : "Play"}
                    </button>
                    {kind === "movies" && (
                      <button
                        aria-label={`Download ${m.title}`}
                        title="Download"
                        onClick={() => {
                          notify("Getting the download link…");
                          startDownload({ kind, id: m.id, title: m.title, note: "" })
                            .then(() => notify("Download started"))
                            .catch((e) => notify(`Download failed: ${err(e)}`));
                        }}
                      >
                        <Download size={14} />
                      </button>
                    )}
                  </div>
                  <button
                    disabled={busy}
                    onClick={() =>
                      void act({ action: m.hidden ? "show" : "hide", id: m.id, kind }, "")
                    }
                  >
                    {m.hidden ? "Show" : "Hide"}
                  </button>
                </div>
              ))}
            </div>
            {d.found > 48 && (
              <div className="fs-pager">
                <button
                  className="fm-secondary"
                  disabled={page < 2}
                  onClick={() => setPage(page - 1)}
                >
                  Back
                </button>
                <span>
                  Page {page} of {num(Math.ceil(d.found / 48))}
                </span>
                <button
                  className="fm-secondary"
                  disabled={page * 48 >= d.found}
                  onClick={() => setPage(page + 1)}
                >
                  Next
                </button>
              </div>
            )}
          </>
        ) : (
          <Empty
            title={q ? `No ${kind} match` : `No API ${kind} yet`}
            description={q ? "Try another search." : "They appear here after the import starts."}
          />
        )}
      </section>
    </>
  );
}

function Vjs({
  vjs,
  refresh,
  notify,
}: {
  vjs: Vj[];
  refresh: () => Promise<void>;
  notify: Notify;
}) {
  const [name, setName] = useState("");
  return (
    <>
      <Heading title="VJs" text="The names you can choose when uploading a movie." />
      <div className="fs-box">
        <form
          className="fs-actions"
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await api("/api/studio/vjs", { name });
              setName("");
              await refresh();
              notify("VJ added");
            } catch (x) {
              notify(err(x));
            }
          }}
        >
          <input
            className="fs-in"
            aria-label="New VJ name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. VJ Junior"
            style={{
              flex: 1,
              minWidth: 180,
              padding: "11px 13px",
              borderRadius: 10,
              border: "1px solid var(--fm-border)",
              background: "#0f1415",
            }}
          />
          <button className="fm-primary">
            <Plus size={16} /> Add VJ
          </button>
        </form>
        <div className="fs-rows" style={{ marginTop: 16 }}>
          {vjs.map((v) => (
            <div className="fs-row" key={v.id}>
              <div>
                <b>{v.name}</b>
                <small>
                  {num(v.movies)} added here{v.status === "inactive" ? " · switched off" : ""}
                </small>
              </div>
              <button
                className="fm-text-button"
                onClick={async () => {
                  try {
                    await api("/api/studio/vjs", {
                      ...v,
                      status: v.status === "active" ? "inactive" : "active",
                    });
                    await refresh();
                  } catch (x) {
                    notify(err(x));
                  }
                }}
              >
                {v.status === "active" ? "Switch off" : "Switch on"}
              </button>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

type Person = Me & { lastLoginAt: number | null };
function Team({ me, notify }: { me: Me; notify: Notify }) {
  const [d, setD] = useState<{
      people: Person[];
      invites: { email: string; role: string; expires_at: number }[];
    } | null>(null),
    [email, setEmail] = useState(""),
    [role, setRole] = useState("manager"),
    [link, setLink] = useState("");
  const load = () =>
    api<typeof d>("/api/studio/team")
      .then(setD)
      .catch((e) => notify(err(e)));
  useEffect(() => {
    void load();
  }, []);
  const act = async (b: Record<string, unknown>, ok: string) => {
      try {
        const r = await api<{ link?: string }>("/api/studio/team", b);
        if (r.link) setLink(r.link);
        notify(ok);
        await load();
      } catch (e) {
        notify(err(e));
      }
    },
    owner = me.role === "owner";
  return (
    <>
      <Heading
        title="Admins"
        text="Who can enter this Studio. An owner can add or remove anyone at any time."
      />
      <div className="fs-two">
        <div className="fs-box">
          <h2>People</h2>
          <p>Owners manage everything. Managers upload and publish movies.</p>
          <div className="fs-rows">
            {d?.people.map((p) => (
              <div className="fs-row" key={p.id}>
                <div>
                  <b>
                    {p.name || p.email}
                    {p.id === me.id ? " (you)" : ""}
                  </b>
                  <small>
                    {p.email} · {p.role === "owner" ? "Owner" : "Manager"}
                    {p.lastLoginAt ? ` · last sign-in ${time(p.lastLoginAt)}` : ""}
                  </small>
                </div>
                {owner && (
                  <div className="fs-actions">
                    <button
                      className="fm-text-button"
                      onClick={() =>
                        void act(
                          {
                            action: "role",
                            id: p.id,
                            role: p.role === "owner" ? "manager" : "owner",
                          },
                          "Role changed",
                        )
                      }
                    >
                      Make {p.role === "owner" ? "manager" : "owner"}
                    </button>
                    <button
                      className="fm-text-button fm-text-danger"
                      onClick={() => {
                        if (confirm(`Remove ${p.email}? They are signed out at once.`))
                          void act({ action: "remove", id: p.id }, "Removed");
                      }}
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
          {!!d?.invites.length && (
            <>
              <h3 className="fs-h">Waiting to join</h3>
              {d.invites.map((i) => (
                <div className="fs-row" key={i.email}>
                  <div>
                    <b>{i.email}</b>
                    <small>
                      {i.role === "owner" ? "Owner" : "Manager"} · link ends {time(i.expires_at)}
                    </small>
                  </div>
                </div>
              ))}
            </>
          )}
        </div>
        {owner && (
          <div className="fs-box">
            <h2>Add an admin</h2>
            <p>Creates a private link. Send it to that person; they choose their own password.</p>
            <form
              className="fs-form"
              onSubmit={(e) => {
                e.preventDefault();
                setLink("");
                void act({ action: "invite", email, role }, "Link created").then(() =>
                  setEmail(""),
                );
              }}
            >
              <Field label="Email">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </Field>
              <Field label="Role">
                <select value={role} onChange={(e) => setRole(e.target.value)}>
                  <option value="manager">Manager</option>
                  <option value="owner">Owner</option>
                </select>
              </Field>
              <button className="fm-primary" style={{ justifySelf: "start" }}>
                Create link
              </button>
            </form>
            {link && (
              <>
                <code className="fs-code">{link}</code>
                <button
                  className="fm-secondary"
                  onClick={() =>
                    void navigator.clipboard.writeText(link).then(() => notify("Link copied"))
                  }
                >
                  Copy link
                </button>
                <p className="fs-note" style={{ marginTop: 10 }}>
                  Works once, for 3 days. Send it only to that person.
                </p>
              </>
            )}
          </div>
        )}
      </div>
    </>
  );
}

function SettingsPage({ notify }: { notify: Notify }) {
  const [cur, setCur] = useState(""),
    [next, setNext] = useState("");
  return (
    <>
      <Heading title="Settings" text="Your password and how visitors are counted." />
      <div className="fs-two">
        <div className="fs-box">
          <h2>Change your password</h2>
          <p>Other devices are signed out.</p>
          <form
            className="fs-form"
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await api("/api/studio/team", { action: "password", current: cur, password: next });
                setCur("");
                setNext("");
                notify("Password changed");
              } catch (x) {
                notify(err(x));
              }
            }}
          >
            <Field label="Current password">
              <input
                type="password"
                autoComplete="current-password"
                required
                value={cur}
                onChange={(e) => setCur(e.target.value)}
              />
            </Field>
            <Field label="New password" hint="At least 12 characters">
              <input
                type="password"
                autoComplete="new-password"
                required
                value={next}
                onChange={(e) => setNext(e.target.value)}
              />
            </Field>
            <button className="fm-primary" style={{ justifySelf: "start" }}>
              Change password
            </button>
          </form>
        </div>
        <div className="fs-box">
          <h2>Counting visitors</h2>
          <p>
            The website counts visits, movie plays and link clicks by itself. It saves no names,
            cookies or IP addresses, and deletes the details after 90 days.
          </p>
        </div>
      </div>
    </>
  );
}

export default function App() {
  const [me, setMe] = useState<Me | null | undefined>(undefined);
  useEffect(() => {
    if (location.hash.startsWith("#invite=")) {
      setMe(null);
      return;
    }
    api<Me>("/api/studio/auth/me")
      .then(setMe)
      .catch(() => setMe(null));
    const out = () => setMe(null);
    addEventListener("studio-signed-out", out);
    return () => removeEventListener("studio-signed-out", out);
  }, []);
  if (me === undefined)
    return (
      <div className="fm-studio">
        <div className="fs-login">
          <p>Opening the Studio…</p>
        </div>
      </div>
    );
  return me ? <Studio me={me} out={() => setMe(null)} /> : <Login done={setMe} />;
}
function Studio({ me, out }: { me: Me; out: () => void }) {
  const [tab, setTab] = useState<Tab>("home"),
    [menu, setMenu] = useState(false),
    [o, setO] = useState<Over | null>(null),
    [titles, setTitles] = useState<Title[]>([]),
    [vjs, setVjs] = useState<Vj[]>([]),
    [fail, setFail] = useState(""),
    [toast, setToast] = useState(""),
    [form, setForm] = useState<Form>(blank),
    [rows, setRows] = useState<Existing[] | null>(null),
    [rowsErr, setRowsErr] = useState(""),
    [linkEdit, setLinkEdit] = useState<Title | null>(null),
    [seek, setSeek] = useState("");
  const notify = useCallback((m: string) => {
    setToast(m);
  }, []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 5000);
    return () => clearTimeout(t);
  }, [toast]);
  const refresh = useCallback(async () => {
    try {
      const [a, b, c] = await Promise.all([
        api<Over>("/api/studio/overview"),
        api<{ titles: Title[] }>("/api/studio/titles"),
        api<{ vjs: Vj[] }>("/api/studio/vjs"),
      ]);
      setO(a);
      setTitles(b.titles);
      setVjs(c.vjs);
      setFail("");
    } catch (e) {
      setFail(err(e));
    }
  }, []);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  const readExisting = useCallback(async () => {
    setRowsErr("");
    try {
      const d = await loadExisting();
      setRows(d.rows);
      await api("/api/studio/existing", d.counts);
      await refresh();
    } catch (e) {
      setRowsErr(err(e));
    }
  }, [refresh]);
  const stale = !!o && (!o.existing || Date.now() - o.existing.at > 86400_000);
  useEffect(() => {
    if (!rows && !rowsErr && (stale || tab === "existing")) void readExisting();
  }, [stale, tab]);
  const up = useUploader(notify, refresh);
  const go = (t: Tab) => {
      if (t === "upload") setForm(blank());
      setLinkEdit(null);
      setSeek("");
      setTab(t);
      setMenu(false);
      scrollTo(0, 0);
    },
    edit = (t: Title) => {
      const byLink = !t.video_uid && !!(t.video_url || t.episodes);
      if (byLink) setLinkEdit(t);
      else setForm(toForm(t));
      setTab(byLink ? "links" : "upload");
      setMenu(false);
      scrollTo(0, 0);
    };
  // From a failed play to the place where that title is fixed.
  const find = (name: string) => {
    const clean = (v: string) => v.toLowerCase().replace(/[^a-z0-9]/g, ""),
      mine = titles.find((t) => clean(t.title) === clean(name));
    if (mine) return edit(mine);
    go("existing");
    setSeek(name.replace(/\s*[·(|].*$/, "").trim());
  };
  const page = PAGES.find((p) => p.id === tab)!;
  return (
    <div className="fm-studio">
      <aside className={`fm-sidebar ${menu ? "is-open" : ""}`}>
        <div className="fs-logo">
          <img src="/freshflix/icon-192.png" alt="" />
          <div>
            <b>Fresh TV</b>
            <small>MANAGEMENT STUDIO</small>
          </div>
        </div>
        <div className="fm-side-scroll">
          <nav className="fm-side-nav" aria-label="Studio menu">
            {PAGES.map((p, i) => (
              <div key={p.id} style={{ display: "contents" }}>
                {p.group && PAGES[i - 1]?.group !== p.group && (
                  <div className="fm-side-label">{p.group}</div>
                )}
                <button
                  className={tab === p.id ? "active" : ""}
                  aria-current={tab === p.id ? "page" : undefined}
                  onClick={() => go(p.id)}
                >
                  <p.icon size={19} />
                  <span>{p.name}</span>
                  {tab === p.id && <span className="fm-active-line" />}
                </button>
              </div>
            ))}
          </nav>
          <div className="fm-side-bottom">
            <button
              className="fm-side-install"
              onClick={() => void api("/api/studio/auth/logout", {}).finally(out)}
            >
              <LogOut size={17} /> Sign out
            </button>
          </div>
        </div>
      </aside>
      {menu && (
        <button
          className="fm-sidebar-scrim"
          onClick={() => setMenu(false)}
          aria-label="Close menu"
        />
      )}
      <main className="fm-workspace">
        <header className="fm-topbar">
          <button
            className="fm-mobile-menu fm-icon-button"
            onClick={() => setMenu(true)}
            aria-label="Open menu"
          >
            <Menu size={21} />
          </button>
          <span className="fm-breadcrumb">
            <strong>{page.name}</strong>
          </span>
          <div className="fm-top-right">
            <span className="fs-note">{me.name || me.email}</span>
          </div>
        </header>
        <div className="fm-content">
          {fail && (
            <div className="fm-alert">
              <div>
                <b>Could not load the Studio</b>
                <p>{fail}</p>
              </div>
              <button onClick={() => void refresh()}>Retry</button>
            </div>
          )}
          {!o ? (
            !fail && <div className="fm-loading">Opening the Studio…</div>
          ) : (
            <>
              {tab === "home" && <Home o={o} go={go} find={find} />}
              {tab === "traffic" && <TrafficPage />}
              {tab === "movies" && (
                <Movies
                  titles={titles}
                  edit={edit}
                  refresh={refresh}
                  notify={notify}
                  add={() => go("links")}
                />
              )}
              {tab === "links" && (
                <LinksPage
                  edit={linkEdit}
                  vjs={vjs}
                  refresh={refresh}
                  notify={notify}
                  back={() => go("movies")}
                />
              )}
              {tab === "front" && <FrontPage notify={notify} />}
              {tab === "history" && <HistoryPage words={ACTIONS} notify={notify} />}
              {tab === "upload" && (
                <UploadPage
                  initial={form}
                  titles={titles}
                  vjs={vjs}
                  job={up.job}
                  startUpload={(i, t, f) => void up.start(i, t, f)}
                  refresh={refresh}
                  notify={notify}
                  back={() => go("movies")}
                  reset={() => {
                    up.clear();
                    go("movies");
                  }}
                />
              )}
              {tab === "api" && <ApiMovies me={me} notify={notify} refresh={refresh} />}
              {tab === "existing" && (
                <ExistingPage
                  key={seek}
                  search={seek}
                  rows={rows}
                  error={rowsErr}
                  reload={() => void readExisting()}
                  notify={notify}
                />
              )}
              {tab === "vjs" && <Vjs vjs={vjs} refresh={refresh} notify={notify} />}
              {tab === "team" && <Team me={me} notify={notify} />}
              {tab === "settings" && <SettingsPage notify={notify} />}
            </>
          )}
        </div>
      </main>
      <nav className="fm-tabbar" aria-label="Main pages">
        {(
          [
            ["home", "Home", LayoutDashboard],
            ["movies", "Movies", Clapperboard],
            ["links", "Add", Plus],
            ["traffic", "Traffic", Activity],
          ] as [Tab, string, typeof Film][]
        ).map(([id, n, I]) => (
          <button
            key={id}
            className={tab === id ? "active" : ""}
            aria-current={tab === id ? "page" : undefined}
            onClick={() => go(id)}
          >
            <I size={21} />
            <span>{n}</span>
          </button>
        ))}
        <button aria-expanded={menu} onClick={() => setMenu(true)}>
          <Menu size={21} />
          <span>Menu</span>
        </button>
      </nav>
      {up.job && !(tab === "upload" && up.job.status === "uploading") && (
        <JobBar
          job={up.job}
          onOpen={() => {
            const t = titles.find((x) => x.id === up.job!.titleId);
            if (t) edit(t);
          }}
          retry={() => {
            const j = up.job!;
            up.clear();
            void up.start(j.titleId, j.title, j.file);
          }}
          close={up.clear}
        />
      )}
      {toast && (
        <div className="fm-toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}
