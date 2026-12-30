import { useEffect, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { api, num, time } from "./api";
import { Empty, Heading, type Notify } from "./ui";
const err = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong");

/** Which shelves the front page shows. */
export function FrontPage({ notify }: { notify: Notify }) {
  const [d, setD] = useState<{
      rows: { title: string; items: number }[];
      hidden: string[];
    } | null>(null),
    [busy, setBusy] = useState("");
  useEffect(() => {
    api<NonNullable<typeof d>>("/api/studio/front")
      .then(setD)
      .catch((e) => notify(err(e)));
  }, []);
  return (
    <>
      <Heading
        title="Front page"
        text="The shelves visitors see on FreshFlix, from top to bottom. Hide the ones you do not want."
      />
      <div className="fs-box">
        {!d ? (
          <div className="fm-loading">Loading…</div>
        ) : (
          <div className="fs-rows">
            {d.rows.map((r) => {
              const off = d.hidden.includes(r.title);
              return (
                <div className="fs-row" key={r.title} style={off ? { opacity: 0.6 } : {}}>
                  <div>
                    <b>{r.title}</b>
                    <small>
                      {off ? "Hidden" : r.items ? `${num(r.items)} titles` : "Empty today"}
                    </small>
                  </div>
                  <button
                    className="fm-secondary"
                    disabled={busy === r.title}
                    aria-label={`${off ? "Show" : "Hide"} ${r.title}`}
                    onClick={async () => {
                      setBusy(r.title);
                      try {
                        const x = await api<{ hidden: string[] }>("/api/studio/front", {
                          title: r.title,
                          hidden: !off,
                        });
                        setD({ ...d, hidden: x.hidden });
                        notify(off ? "Shelf is shown" : "Shelf is hidden");
                      } catch (e) {
                        notify(err(e));
                      } finally {
                        setBusy("");
                      }
                    }}
                  >
                    {off ? <Eye size={15} /> : <EyeOff size={15} />} {off ? "Show" : "Hide"}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}

type Log = { actor: string; action: string; detail: string; created_at: number };
export function LogRows({ rows, words }: { rows: Log[]; words: Record<string, string> }) {
  return (
    <div className="fs-rows">
      {rows.map((a, i) => (
        <div className="fs-row" key={i}>
          <div>
            <b>
              {a.actor.split("@")[0]} {words[a.action] || a.action.replaceAll("_", " ")}
            </b>
            <small>{a.detail}</small>
          </div>
          <small>{time(a.created_at)}</small>
        </div>
      ))}
    </div>
  );
}
export function HistoryPage({ words, notify }: { words: Record<string, string>; notify: Notify }) {
  const [page, setPage] = useState(1),
    [d, setD] = useState<{ rows: Log[]; more: boolean } | null>(null);
  useEffect(() => {
    api<{ rows: Log[]; more: boolean }>(`/api/studio/history?page=${page}`)
      .then(setD)
      .catch((e) => notify(err(e)));
  }, [page]);
  return (
    <>
      <Heading title="History" text="Everything admins did in the Studio, newest first." />
      <div className="fs-box">
        {!d ? (
          <div className="fm-loading">Loading…</div>
        ) : d.rows.length ? (
          <>
            <LogRows rows={d.rows} words={words} />
            <div className="fs-pager">
              <button
                className="fm-secondary"
                disabled={page < 2}
                onClick={() => setPage(page - 1)}
              >
                Newer
              </button>
              <button className="fm-secondary" disabled={!d.more} onClick={() => setPage(page + 1)}>
                Older
              </button>
            </div>
          </>
        ) : (
          <Empty title="Nothing yet" description="Changes appear here as soon as they are made." />
        )}
      </div>
    </>
  );
}
