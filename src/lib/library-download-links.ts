/** Exodus public PDF endpoint only; never permit paths or arbitrary query targets. */
export function isExodusPdfLink(source: string) {
  try {
    const url = new URL(source);
    const ids = url.searchParams.getAll('id');
    return url.protocol === 'https:' && url.hostname === 'exoduspublishers.org' &&
      !url.username && !url.password && !url.port && !url.hash &&
      url.pathname === '/view_resource.php' && ids.length === 1 &&
      /^[a-zA-Z0-9][a-zA-Z0-9_. -]*\.pdf$/i.test(ids[0] ?? '') &&
      !ids[0]?.includes('..') && url.searchParams.getAll('download').length <= 1 &&
      (!url.searchParams.has('download') || url.searchParams.get('download') === 'true') &&
      [...url.searchParams.keys()].every(key => key === 'id' || key === 'download');
  } catch { return false; }
}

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