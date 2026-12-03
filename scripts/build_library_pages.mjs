/** Recovery export is opt-in and never modifies production-owned publishing files. */
import { cp, mkdtemp, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { materialize } from './build_standalone.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const excluded = new Set(['.git', '.jj', '.lovable', '.site-import', 'node_modules', 'dist', 'dist-ssr', '.output', '.tanstack', '.nitro', '.wrangler', '__pycache__', '.oj-cache']);
const staging = await mkdtemp(join(tmpdir(), 'fresh-teacher-recovery-'));
try {
  await cp(root, staging, { recursive: true, filter: path => {
    const name = path.split('/').pop() || '';
    return !excluded.has(name) && !name.startsWith('.env') && !name.startsWith('.dev.vars') && !/\.(pem|key|local|log|tsbuildinfo)$/.test(name);
  } });
  await materialize(staging, process.env['STANDALONE_ASSET_ORIGIN'] || 'https://id-preview--6bbc484f-1a5e-49da-ad3d-d86714cbb7ea.lovable.app');
  const env = { ...process.env, VITE_PUBLIC_SITE_URL: 'https://fresh-teacher.github.io', VITE_LIBRARY_DOCUMENT_PAGES: 'true' };
  for (const [command, args] of [
    ['bun', ['install', '--frozen-lockfile']],
    ['bun', ['x', 'vite', 'build', '--config', 'vite.library-pages.config.ts']],
    ['python3', ['scripts/prepare_github_pages.py']],
    ['python3', ['scripts/prepare_library_pages.py']],
  ]) {
    const result = spawnSync(command, args, { cwd: staging, stdio: 'inherit', env });
    if (result.error || result.status !== 0) throw result.error || new Error('Recovery export failed; deployment refused');
  }
  if (!await stat(join(staging, 'dist/client/index.html')).catch(() => null)) throw new Error('Missing recovery output');
  await rm(join(root, 'dist'), { recursive: true, force: true });
  await cp(join(staging, 'dist'), join(root, 'dist'), { recursive: true });
} finally {
  await rm(staging, { recursive: true, force: true });
}