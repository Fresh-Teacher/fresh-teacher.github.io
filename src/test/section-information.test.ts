import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { sectionDetails, sectionFooterLinks } from '@/components/section-information';
import { githubPagesPaths } from '../../scripts/github-pages-config';
import { isAdPage } from '@/lib/adsense';

describe('Entertainment information destinations', () => {
  for (const section of ['radio', 'tv', 'tube', 'music', 'games'] as const) {
    it(`${section} links stay in the section, have real routes, export on Pages and exclude ads`, () => {
      const links = sectionFooterLinks(section);
      for (const { to } of [...links.quickLinks, ...links.legalLinks]) {
        expect(to.startsWith(`${sectionDetails[section].home}/`)).toBe(true);
        const route = readFileSync(`src/routes/${to.slice(1).replaceAll('/', '.')}.tsx`, 'utf8');
        expect(route).toContain(`createFileRoute('${to}')`);
        expect(githubPagesPaths()).toContain(to);
        expect(isAdPage(to)).toBe(false);
      }
    });
  }
});
