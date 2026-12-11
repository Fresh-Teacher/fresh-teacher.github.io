import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { tmpdir } from 'node:os';
import type { Plugin } from 'vite';

// Materialize the immutable snapshot during tooling, never through a browser or server request.
export function radioCatalogPlugin(kind: 'radio' | 'tv' = 'radio'): Plugin {
  let root = process.cwd();
  let pending: Promise<string> | undefined;
  async function loadSnapshot() {
    const pointerPath = resolve(root, kind === 'radio' ? 'src/lib/music/international-stations-catalog.json.asset.json' : 'src/lib/freshflix/international-tv.json.asset.json');
    const pointer = JSON.parse(await readFile(pointerPath, 'utf8')) as { asset_id?: string; url: string; size: number };
    const cache = resolve(tmpdir(), 'fresh-radio-assets', `${pointer.asset_id ?? 'local'}.json`);
    let payload: string;
    if (pointer.url.startsWith('/local-media/')) {
      payload = await readFile(resolve(root, 'public', `.${pointer.url}`), 'utf8');
    } else {
      try { payload = await readFile(cache, 'utf8'); }
      catch {
        await mkdir(resolve(tmpdir(), 'fresh-radio-assets'), { recursive: true });
        try {
          execFileSync('lovable-assets', ['get', '--file', pointerPath, '--output', cache], { stdio: 'pipe' });
          payload = await readFile(cache, 'utf8');
        } catch {
          const origin = process.env['STANDALONE_ASSET_ORIGIN'] ?? 'https://id-preview--cd3898d1-0d7b-45e1-9c13-303df6586c97.lovable.app';
          const response = await fetch(new URL(pointer.url, origin), { signal: AbortSignal.timeout(60000) });
          if (!response.ok) throw new Error(`Radio snapshot download failed: ${response.status}`);
          payload = await response.text();
          await writeFile(cache, payload);
        }
      }
    }
    if (Buffer.byteLength(payload) !== pointer.size || !Array.isArray(JSON.parse(payload))) throw new Error('Radio snapshot is incomplete or invalid.');
    return `export default ${payload};`;
  }
  return {
    name: `fresh-${kind}-static-snapshot`, enforce: 'pre',
    configResolved(config) { root = config.root; },
    resolveId(id) { return id === `virtual:fresh-${kind}-catalog` ? `\0fresh-${kind}-catalog` : null; },
    load(id) {
      if (id !== `\0fresh-${kind}-catalog`) return null;
      pending ??= loadSnapshot();
      return pending;
    },
  };
}