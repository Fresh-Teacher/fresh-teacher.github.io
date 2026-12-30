export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}
export async function api<T>(url: string, body?: unknown, method?: string): Promise<T> {
  const r = await fetch(url, {
    method: method || (body === undefined ? "GET" : "POST"),
    cache: "no-store",
    credentials: "same-origin",
    ...(body === undefined
      ? {}
      : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
  });
  const d = (await r.json().catch(() => ({}))) as T & { error?: string };
  if (!r.ok) {
    if (r.status === 401 && !url.startsWith("/api/studio/auth/"))
      dispatchEvent(new Event("studio-signed-out"));
    throw new ApiError(d.error || "Something went wrong. Please try again.", r.status);
  }
  return d;
}
export const num = (n: number) => Number(n || 0).toLocaleString("en-GB");
export const size = (b: number) =>
  b >= 1e12
    ? (b / 1e12).toFixed(2) + " TB"
    : b >= 1e9
      ? (b / 1e9).toFixed(1) + " GB"
      : b >= 1e6
        ? Math.round(b / 1e6) + " MB"
        : b
          ? "under 1 MB"
          : "0 GB";
export const date = (t: number) =>
  new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
export const time = (t: number) =>
  new Date(t).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
