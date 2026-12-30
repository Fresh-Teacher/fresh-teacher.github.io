import { useEffect, useRef, useState } from "react";
import { api, num, time } from "./api";
import { Heading } from "./ui";
type Day = { day: string; views: number; visitors: number; plays: number; links: number };
type Report = {
  series: Day[];
  movies: { movie: string; plays: number; people: number; links: number }[];
  links: { target: string; movie: string; type: string; clicks: number; people: number }[];
  countries: { country: string; visitors: number }[];
  devices: { device: string; visitors: number }[];
  referrers: { referrer: string; visitors: number }[];
  pages: { path: string; views: number }[];
  fails: { movie: string; fails: number; last: number }[];
  lastEventAt: number | null;
};
const label = (d: string) =>
  new Date(d + "T12:00:00Z").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
const names = new Intl.DisplayNames(["en"], { type: "region" });
const country = (c: string) => {
  try {
    return c && /^[A-Z]{2}$/.test(c) && c !== "XX" && c !== "T1" ? names.of(c)! : "Unknown";
  } catch {
    return "Unknown";
  }
};
function Bars({
  title,
  text,
  days,
  field,
}: {
  title: string;
  text: string;
  days: Day[];
  field: "visitors" | "plays";
}) {
  const box = useRef<HTMLDivElement>(null),
    [W, setW] = useState(600);
  // Draw at the real width, so labels keep their shape on phones.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const o = new ResizeObserver((e) => setW(Math.max(220, Math.round(e[0]!.contentRect.width))));
    o.observe(el);
    return () => o.disconnect();
  }, []);
  const [on, setOn] = useState<number | null>(null),
    H = 170,
    top = 12,
    base = H - 22,
    left = 34;
  const max = Math.max(...days.map((d) => d[field])),
    step = Math.max(
      1,
      [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000, 100000].find(
        (s) => s * 4 >= max,
      ) || 200000,
    ),
    roof = Math.max(step, Math.ceil(max / step) * step),
    slot = (W - left) / days.length,
    bw = Math.min(24, Math.max(2, slot - 3));
  const every = Math.ceil(days.length / Math.max(3, Math.floor(W / 95)));
  return (
    <div className="fs-box">
      <h2>{title}</h2>
      <p>{text}</p>
      <div className="fs-chart" ref={box} onMouseLeave={() => setOn(null)}>
        <svg
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`${title}: ${days.map((d) => `${label(d.day)} ${d[field]}`).join(", ")}`}
        >
          {Array.from({ length: Math.round(roof / step) + 1 }, (_, i) => i * step).map((v) => {
            const y = base - (v / roof) * (base - top);
            return (
              <g key={v}>
                <line x1={left} x2={W} y1={y} y2={y} stroke="#283033" />
                <text x={left - 7} y={y + 4} textAnchor="end">
                  {num(v)}
                </text>
              </g>
            );
          })}
          {days.map((d, i) => {
            const h = (d[field] / roof) * (base - top),
              x = left + i * slot + (slot - bw) / 2,
              r = Math.min(4, h, bw / 2),
              y = base - h;
            return (
              <g key={d.day}>
                {h > 0 && (
                  <path
                    d={`M${x} ${base}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + bw - r}Q${x + bw} ${y} ${x + bw} ${y + r}V${base}Z`}
                    fill={on === i ? "#f4cc46" : "#d9a92b"}
                  />
                )}
                {i % every === 0 && (
                  <text x={left + i * slot + slot / 2} y={H - 4} textAnchor="middle">
                    {label(d.day)}
                  </text>
                )}
                <rect
                  x={left + i * slot}
                  y={0}
                  width={slot}
                  height={H}
                  fill="transparent"
                  tabIndex={0}
                  aria-label={`${label(d.day)}: ${d[field]}`}
                  onMouseEnter={() => setOn(i)}
                  onFocus={() => setOn(i)}
                  onClick={() => setOn(i)}
                  style={{ outline: "none" }}
                />
              </g>
            );
          })}
        </svg>
        {on !== null && (
          <div
            className="fs-tip"
            style={{
              left: `clamp(60px, ${((left + on * slot + slot / 2) / W) * 100}%, calc(100% - 60px))`,
            }}
          >
            <b>{num(days[on]![field])}</b> · {label(days[on]!.day)}
          </div>
        )}
      </div>
      <details className="fs-table">
        <summary>Show as a table</summary>
        <div className="fs-rows">
          {[...days].reverse().map((d) => (
            <div className="fs-row" key={d.day}>
              <div>{label(d.day)}</div>
              <span>{num(d[field])}</span>
            </div>
          ))}
        </div>
      </details>
    </div>
  );
}
const Table = ({
  title,
  text,
  rows,
  none,
}: {
  title: string;
  text: string;
  rows: { a: string; b?: string; n: string }[];
  none: string;
}) => (
  <div className="fs-box">
    <h2>{title}</h2>
    <p>{text}</p>
    {rows.length ? (
      <div className="fs-rows">
        {rows.map((r, i) => (
          <div className="fs-row" key={i}>
            <div>
              <b>{r.a}</b>
              {r.b && <small>{r.b}</small>}
            </div>
            <span>{r.n}</span>
          </div>
        ))}
      </div>
    ) : (
      <p className="fs-note">{none}</p>
    )}
  </div>
);
export function TrafficPage() {
  const [days, setDays] = useState(7),
    [d, setD] = useState<Report | null>(null),
    [err, setErr] = useState("");
  useEffect(() => {
    let live = true;
    const load = () =>
      api<Report>(`/api/studio/traffic?days=${days}`)
        .then((x) => {
          if (live) {
            setD(x);
            setErr("");
          }
        })
        .catch((e) => live && setErr(e.message));
    void load();
    const t = setInterval(() => {
      if (!document.hidden) void load();
    }, 60000);
    return () => {
      live = false;
      clearInterval(t);
    };
  }, [days]);
  const sum = (k: keyof Omit<Day, "day">) => num(d?.series.reduce((a, x) => a + x[k], 0) || 0),
    n = (x: number, w: string) => `${num(x)} ${w}${x === 1 ? "" : "s"}`;
  return (
    <>
      <Heading
        title="Traffic"
        text="Who visits the website, what they watch and which links they open. Updates every minute."
      />
      <div className="fs-seg" role="group" aria-label="Period">
        {(
          [
            [1, "Today"],
            [7, "7 days"],
            [30, "30 days"],
            [90, "90 days"],
          ] as [number, string][]
        ).map(([v, t]) => (
          <button key={v} aria-pressed={days === v} onClick={() => setDays(v)}>
            {t}
          </button>
        ))}
      </div>
      {err && (
        <p className="fs-error" role="alert">
          {err}
        </p>
      )}
      {!d ? (
        !err && <div className="fm-loading">Loading traffic…</div>
      ) : (
        <>
          {!d.lastEventAt && (
            <div className="fm-inline-warning" style={{ marginBottom: 18 }}>
              No visits counted yet. They appear here after people open the website on this address.
            </div>
          )}
          <div className="fs-cards">
            {(
              [
                ["Visitors", "visitors", "Each person counts once a day"],
                ["Pages opened", "views", "Every page on the website"],
                ["Movies played", "plays", "The video really started"],
                ["Links and downloads", "links", "Clicks to other sites and files"],
              ] as [string, "visitors", string][]
            ).map(([t, k, s]) => (
              <div className="fs-card" key={t}>
                <span>{t}</span>
                <strong>{sum(k)}</strong>
                <small>{s}</small>
              </div>
            ))}
          </div>
          {days > 1 && (
            <div className="fs-two">
              <Bars title="Visitors per day" text="Uganda time" days={d.series} field="visitors" />
              <Bars
                title="Movies played per day"
                text="Uganda time"
                days={d.series}
                field="plays"
              />
            </div>
          )}
          <div className="fs-two">
            <Table
              title="Most watched movies"
              text="By number of plays"
              none="No plays yet."
              rows={d.movies.map((m) => ({
                a: m.movie,
                b: `${n(m.people, "visitor")} · ${n(m.links, "link click")}`,
                n: n(m.plays, "play"),
              }))}
            />
            <Table
              title="Links people open"
              text="Downloads and links to other sites"
              none="No link clicks yet."
              rows={d.links.map((l) => ({
                a: l.target,
                b: `${l.type === "download" ? "Download" : "Link"}${l.movie ? " · " + l.movie : ""} · ${n(l.people, "visitor")}`,
                n: n(l.clicks, "click"),
              }))}
            />
            <Table
              title="Countries"
              text="Where visitors are"
              none="No visitors yet."
              rows={d.countries.map((c) => ({
                a: country(c.country),
                n: n(c.visitors, "visitor"),
              }))}
            />
            <Table
              title="Movies that failed to play"
              text="Check these first"
              none="No failed plays."
              rows={d.fails.map((f) => ({
                a: f.movie || "Unknown movie",
                b: `Last: ${time(f.last)}`,
                n: n(f.fails, "fail"),
              }))}
            />
            <Table
              title="Where visitors come from"
              text="Other websites that sent them"
              none="Only direct visits so far."
              rows={d.referrers.map((c) => ({ a: c.referrer, n: n(c.visitors, "visitor") }))}
            />
            <Table
              title="Phones and computers"
              text="What visitors use"
              none="No visitors yet."
              rows={d.devices.map((c) => ({ a: c.device, n: n(c.visitors, "visitor") }))}
            />
            <Table
              title="Most opened pages"
              text="By number of views"
              none="No pages yet."
              rows={d.pages.map((p) => ({ a: p.path, n: n(p.views, "view") }))}
            />
          </div>
        </>
      )}
    </>
  );
}
