import { readdir, readFile, writeFile } from 'node:fs/promises';
import { CATALOG_REPO_RAW } from '../src/lib/remote-catalog';
import { countClassResources, type ClassHubData } from '../src/lib/class-hubs';

// Run with bun whenever the pinned catalog or local integrated collections change.
// Only a small path-to-total index enters the app; downloaded catalogs stay in /tmp.
const resource = JSON.parse(await readFile('src/data/resource-manifest.json', 'utf8'));
const legacy = JSON.parse(await readFile('src/data/legacy/manifest.json', 'utf8'));
const repos = JSON.parse(await readFile('src/data/catalog/repositories.json', 'utf8')).repositories;
const paths = new Set<string>();
for (const file of (await readdir('src/data/class-hubs')).sort()) {
  const hub: ClassHubData = JSON.parse(await readFile(`src/data/class-hubs/${file}`, 'utf8'));
  for (const menu of hub.menus) {
    if (menu.href) paths.add(menu.href.slice(1));
    for (const item of menu.items) if ('href' in item) paths.add(item.href.slice(1));
  }
}
const additions = new Map<string, { pdfUrl: string }[]>();
for (const file of (await readdir('src/data/integrated-documents')).sort()) {
  const entries = JSON.parse(await readFile(`src/data/integrated-documents/${file}`, 'utf8')) as { paths: string[]; item: { pdfUrl: string } }[];
  for (const entry of entries) for (const path of entry.paths) {
    if (!paths.has(path)) continue;
    const items = additions.get(path) ?? [];
    items.push(entry.item);
    additions.set(path, items);
  }
}
const counts: Record<string, number> = {};
const ordered = [...paths].sort();
for (let offset = 0; offset < ordered.length; offset += 6) {
  await Promise.all(ordered.slice(offset, offset + 6).map(async path => {
    const entry = resource[path] ?? legacy[path] ?? repos[path.slice(5)];
    if (!entry) throw new Error(`No catalog for ${path}`);
    const kind = resource[path] ? 'resources' : legacy[path] ? 'legacy' : 'repositories';
    const url = `${CATALOG_REPO_RAW}/src/data/catalog/page-items/${kind}/${entry.data}`;
    let response = await fetch(url);
    if (!response.ok) response = await fetch(url);
    if (!response.ok) throw new Error(`Catalog unavailable: ${path} (${response.status})`);
    const items = await response.json() as { pdfUrl: string }[];
    const extra = /^(?:Primary|Senior|Baby|Middle|Top|more\/)/.test(path) ? additions.get(path) ?? [] : [];
    counts[path] = countClassResources(items, extra);
  }));
  console.log(`Counted ${Math.min(offset + 6, ordered.length)}/${ordered.length} cards`);
}
await writeFile(process.argv[2] ?? 'src/data/class-resource-counts.json', JSON.stringify({ source: CATALOG_REPO_RAW, counts }, null, 2) + '\n');