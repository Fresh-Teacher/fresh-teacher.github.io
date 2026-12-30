/**
 * Every download uses its web address so browsers and Android WebView wrappers can
 * hand it to the system download manager. A `blob:` address can crash that manager.
 */
export function downloadLink(url: string, filename: string) {
  const a = document.createElement('a');
  a.href = new URL(url, window.location.href).href;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}
