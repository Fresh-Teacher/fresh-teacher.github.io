/** Public Google file links use provider previews/downloads, never browser fetch or our proxy. */
export function googleDocument(url: string) {
  let parsed: URL;
  try { parsed = new URL(url); } catch { return null; }
  if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.port) return null;
  const validId = (id: string | null | undefined): id is string => Boolean(id && /^[a-zA-Z0-9_-]+$/.test(id));
  if (parsed.hostname === 'drive.google.com' || (parsed.hostname === 'drive.usercontent.google.com' && parsed.pathname === '/download')) {
    const id = parsed.pathname.match(/^\/file\/d\/([^/]+)(?:\/(?:view|preview|edit))?\/?$/)?.[1]
      ?? (/^\/(?:open|uc|download)\/?$/.test(parsed.pathname) ? parsed.searchParams.get('id') : null);
    if (!validId(id)) return null;
    const resourceKey = parsed.searchParams.get('resourcekey');
    const suffix = resourceKey ? `&resourcekey=${encodeURIComponent(resourceKey)}` : '';
    return {
      previewUrl: `https://drive.google.com/file/d/${id}/preview${resourceKey ? `?resourcekey=${encodeURIComponent(resourceKey)}` : ''}`,
      downloadUrl: `https://drive.google.com/uc?export=download&id=${id}${suffix}`,
    };
  }
  if (parsed.hostname !== 'docs.google.com') return null;
  const match = parsed.pathname.match(/^\/(document|spreadsheets|presentation)\/d\/([^/]+)(?:\/(?:edit|view|preview|export))?\/?$/);
  const kind = match?.[1];
  const id = match?.[2];
  if (!kind || !validId(id)) return null;
  const base = `https://docs.google.com/${kind}/d/${id}`;
  return {
    previewUrl: `${base}/preview`,
    downloadUrl: `${base}/export${kind === 'document' ? '?format=pdf' : kind === 'presentation' ? '/pdf' : '?format=xlsx'}`,
  };
}