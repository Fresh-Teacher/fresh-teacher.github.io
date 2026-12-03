import resources from '@/data/resource-manifest.json';
import legacy from '@/data/legacy/manifest.json';

const registered = new Set([...Object.keys(resources), ...Object.keys(legacy)]);

/** Only recover an old flipbook URL when its exact original catalog page exists. */
export function legacyRecoveryTarget(pathname: string): string | undefined {
  let path: string;
  try { path = decodeURIComponent(pathname).replace(/^\/+/, '').replace(/\/+$/, ''); }
  catch { return undefined; }
  const match = /^Pdflip\/(.+\.html)$/.exec(path);
  const target = match?.[1];
  return target && registered.has(target) && target !== 'index.html' && !/^google[0-9a-f]+\.html$/.test(target)
    ? `/${target}` : undefined;
}

export function legacyRecoveryPaths(): string[] {
  return [...registered].map(path => `/Pdflip/${path}`).filter(path => legacyRecoveryTarget(path) !== undefined).sort();
}