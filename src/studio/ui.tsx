import type { ReactNode } from "react";
import { Film } from "lucide-react";
export const Field = ({
  label,
  children,
  hint,
}: {
  label: string;
  children: ReactNode;
  hint?: string | undefined;
}) => (
  <label className="fm-field">
    <span>{label}</span>
    {children}
    {hint && <small>{hint}</small>}
  </label>
);
export const Empty = ({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) => (
  <div className="fm-empty">
    <div className="fm-empty-icon">
      <Film size={26} />
    </div>
    <h3>{title}</h3>
    <p>{description}</p>
    {action}
  </div>
);
export const Status = ({ status }: { status: string }) => (
  <span className={`fm-status ${status}`}>
    <span className="fm-status-dot" />
    {status === "published" ? "Live" : "Draft"}
  </span>
);
export const Heading = ({
  title,
  text,
  children,
}: {
  title: string;
  text: string;
  children?: ReactNode;
}) => (
  <div className="fm-heading-row">
    <div>
      <h1>{title}</h1>
      <p>{text}</p>
    </div>
    {children && <div className="fm-heading-actions">{children}</div>}
  </div>
);
export type Notify = (m: string) => void;
export type Vj = { id: string; name: string; aliases: string; status: string; movies: number };
export type Title = {
  id: string;
  title: string;
  kind: string;
  genre: string;
  synopsis: string;
  year: number;
  minutes: number;
  rating: string;
  language: string;
  vj_id: string | null;
  vj_name: string | null;
  poster_url: string;
  video_uid: string;
  video_url: string;
  download_url: string;
  episodes: number;
  source_file: string;
  file_bytes: number;
  status: string;
  featured: number;
  rights_confirmed: number;
  created_at: number;
  published_at: number | null;
};
