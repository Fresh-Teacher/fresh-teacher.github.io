/** Allow only Sharebility's public download-manager endpoints with numeric IDs. */
export function isLibraryDownloadLink(url: string) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && ['sharebility.net', 'www.sharebility.net'].includes(parsed.hostname) &&
      !parsed.username && !parsed.password && !parsed.port &&
      (parsed.pathname === '/' || /^\/download\/[^/]+\/?$/.test(parsed.pathname)) &&
      /^\d+$/.test(parsed.searchParams.get('wpdmdl') ?? '');
  } catch { return false; }
}