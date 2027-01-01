import { afterEach, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { themeSectionForPath, syncSectionTheme, themeBootstrap } from '@/lib/theme';
import { githubPagesPaths } from '../../../scripts/github-pages-config';
afterEach(() => { window.history.replaceState({}, '', '/'); document.documentElement.classList.remove('dark'); });
it.each(['/jobs', '/jobs/browse', '/jobs/companies', '/jobs/alerts', '/jobs/123'])('keeps %s in its independent light section', path => {
  expect(themeSectionForPath(path)).toBe('jobs');
  window.history.replaceState({}, '', path);
  document.documentElement.classList.add('dark');
  new Function(themeBootstrap)();
  expect(document.documentElement.classList.contains('dark')).toBe(false);
  syncSectionTheme('jobs'); syncSectionTheme('radio', 'dark');
  expect(document.documentElement.classList.contains('dark')).toBe(false);
});
it('includes all fixed Jobs pages in the standalone publishing list', () => {
  expect(githubPagesPaths()).toEqual(expect.arrayContaining(['/jobs', '/jobs/browse', '/jobs/companies', '/jobs/alerts']));
});
it('keeps every archived row and detail shard from the imported source', () => {
  const base = 'public/data/jobs/';
  const manifest = JSON.parse(readFileSync(base + 'manifest.json', 'utf8')) as {total: number; years: {year: string; count: number}[]};
  const rows = manifest.years.flatMap(({year, count}) => {
    const list = JSON.parse(readFileSync(`${base}lists/${year}.json`, 'utf8')) as [number, ...unknown[]][];
    expect(list).toHaveLength(count); return list;
  });
  expect(rows).toHaveLength(103343);
  expect(rows).toHaveLength(manifest.total);
  expect(new Set(rows.map(row => row[0])).size).toBe(manifest.total);
  const shards = new Map<number, Record<string, unknown>>();
  for (const [id] of rows) {
    const shard = Math.floor(id / 500);
    if (!shards.has(shard)) shards.set(shard, JSON.parse(readFileSync(`${base}details/${shard}.json`, 'utf8')));
    expect(shards.get(shard)?.[String(id)]).toBeDefined();
  }
});
