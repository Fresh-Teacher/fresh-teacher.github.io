import { readdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { cloudflareDocumentUrl } from '../src/lib/cloudflare-documents';
import { cloudflareSongUrl, cloudflareImageUrl } from '../src/lib/cloudflare-media';

// Read-only storage audit. Output stays in /tmp until the completed results are reviewed.
const out = process.argv[2] ?? '/tmp/cloudflare-audit';
const perGroup = Number(process.argv[3] ?? 30);
const groups = new Map<string, Map<string, string>>();
function add(source: string, stored: string | null, category: string) {
  if (!stored) return;
  const key = ['radio', 'tv'].includes(category) ? category : `${category}:${new URL(source).hostname}`;
  const group = groups.get(key) ?? new Map<string, string>();
  group.set(source, stored); groups.set(key, group);
}
function walk(value: unknown) {
  if (Array.isArray(value)) { value.forEach(walk); return; }
  if (!value || typeof value !== 'object') return;
  for (const [key, item] of Object.entries(value)) {
    if (typeof item === 'string' && item.startsWith('https://')) {
      if (key === 'pdfUrl') add(item, cloudflareDocumentUrl(item), 'documents');
      if (['audioUrl', 'audio_url', 'audio', 'url'].includes(key)) add(item, cloudflareSongUrl(item), 'songs');
      add(item, cloudflareImageUrl(item), 'images');
    } else walk(item);
  }
}
async function scan(dir: string) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = resolve(dir, entry.name);
    if (entry.isDirectory()) await scan(path);
    else if (entry.name.endsWith('.json')) walk(JSON.parse(await readFile(path, 'utf8')));
  }
}
await scan('src/data/new-documents');
await scan('src/data/music');
await scan('public/data/music-catalog');
walk(JSON.parse(await readFile('src/data/legacy/asset-map.json', 'utf8')));
for (const entry of await readdir('src/lib/music')) {
  if (!/^radio-(?:home-)?snapshot.*\.json$/.test(entry)) continue;
  const rows = JSON.parse(await readFile(`src/lib/music/${entry}`, 'utf8'));
  for (const row of rows) if (typeof row[6] === 'string' && row[6].startsWith('https://')) add(row[6], cloudflareImageUrl(row[6], 'radio'), 'radio');
}
for (const entry of await readdir('src/lib/freshflix')) {
  if (!/^tv-(?:home-)?snapshot.*\.json$/.test(entry)) continue;
  const rows = JSON.parse(await readFile(`src/lib/freshflix/${entry}`, 'utf8'));
  for (const row of rows) if (typeof row[3] === 'string' && row[3].startsWith('https://')) add(row[3], cloudflareImageUrl(row[3], 'tv'), 'tv');
}
const lessons = JSON.parse(await readFile('src/data/freshflix/educational-videos.json', 'utf8')) as {id: string}[];
for (const lesson of lessons) {
  const source = `https://i.ytimg.com/vi/${lesson.id}/mqdefault.jpg`;
  add(source, cloudflareImageUrl(source), 'lessons');
}
// Include GitHub library shards, which are remote catalogs rather than bundled new documents.
const { CATALOG_REPO_RAW } = await import('../src/lib/remote-catalog');
for (const repo of ['baby', 'p7-past-papers', 's4-past-papers', 's1']) {
  const response = await fetch(`${CATALOG_REPO_RAW}/src/data/catalog/page-items/repositories/${repo}.json`);
  if (!response.ok) throw new Error(`Catalog ${repo}: ${response.status}`);
  walk(await response.json());
}
const candidates = [...groups].flatMap(([group, entries]) => [...entries].sort(([a], [b]) => a.localeCompare(b)).slice(0, perGroup).map(([source, stored]) => ({group, source, stored})));
const results: {group: string; source: string; stored: string; status: number; present: boolean}[] = [];
let cursor = 0;
await Promise.all(Array.from({length: 8}, async () => {
  while (cursor < candidates.length) {
    const candidate = candidates[cursor++];
    if (!candidate) continue;
    let status = 0, present = false;
    try {
      const response = await fetch(candidate.stored, {method: 'HEAD', headers: {'User-Agent': 'Mozilla/5.0'}, redirect: 'error', signal: AbortSignal.timeout(10000)});
      status = response.status;
      present = response.ok && Number(response.headers.get('content-length')) > 0 && !/text\/html|application\/json/i.test(response.headers.get('content-type') ?? '');
    } catch { /* Unknown is not proof of absence. */ }
    results.push({...candidate, status, present});
  }
}));
await writeFile(`${out}.json`, JSON.stringify(results, null, 2));
await writeFile(`${out}-verified.json`, JSON.stringify([...new Set(results.filter(r => r.present).map(r => r.stored))].sort(), null, 2));
console.log(JSON.stringify({checked: results.length, verified: results.filter(r => r.present).length, groups: [...groups].map(([group, entries]) => ({group, catalogUrls: entries.size, checked: results.filter(r => r.group === group).length, verified: results.filter(r => r.group === group && r.present).length}))}, null, 2));