/**
 * Android app wrappers (WebView) pass every download to the system download manager,
 * which only accepts http/https addresses and crashes the app on a `blob:` one.
 */
export function needsDirectDownloadLink(userAgent = typeof navigator === 'undefined' ? '' : navigator.userAgent) {
  if (!/Android/i.test(userAgent)) return false;
  return /; wv\)/.test(userAgent) || /Version\/\d+\.\d+ Chrome\//.test(userAgent);
}

/** Hands the file's own web address to the browser or app, so its download manager fetches it. */
export function downloadLink(url: string, filename: string) {
  const a = document.createElement('a');
  a.href = new URL(url, window.location.href).href;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
