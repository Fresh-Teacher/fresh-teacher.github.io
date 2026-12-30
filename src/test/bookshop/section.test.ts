import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { themeSectionForPath } from '@/lib/theme';
import { githubPagesPaths } from '../../../scripts/github-pages-config';

const files = readdirSync('src/routes').filter(name => name.startsWith('bookshop.')).map(name => readFileSync(`src/routes/${name}`, 'utf8'));

describe('Bookshop inside the shared app', () => {
  it('is its own section, separate from the Library', () => {
    expect(themeSectionForPath('/bookshop')).toBe('bookshop');
    expect(themeSectionForPath('/bookshop/shop/primary')).toBe('bookshop');
    expect(themeSectionForPath('/library')).toBe('library');
  });
  it('keeps every internal link and picture inside the Bookshop', () => {
    for (const text of files) {
      for (const [, path = ''] of text.matchAll(/(?:href|to|src|action)="(\/[^"]*)"/g)) expect(path).toMatch(/^\/bookshop(?:\/|$)/);
      for (const [file = ''] of text.matchAll(/\/bookshop\/site-assets\/[\w.-]+/g)) expect(existsSync(`public${file}`), file).toBe(true);
    }
  });
  it('exports every fixed Bookshop page to static hosting', () => {
    const fixed = files.filter(text => text.includes('sitemap: true')).map(text => /createFileRoute\("([^"]+)"/.exec(text)?.[1]?.replace('_/', '/').replace(/\/$/, ''));
    // Turning one page's sitemap on or off is a normal edit, so only an empty list is a fault.
    expect(fixed.length).toBeGreaterThan(20);
    expect(githubPagesPaths()).toEqual(expect.arrayContaining(fixed));
  });
});
