import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { githubPagesPaths, MAX_STATIC_PAGES } from '../../scripts/github-pages-config';

it('keeps the GitHub address public and uses the primary Lovable domain as backend for standalone media', () => {
  const workflow = readFileSync('.github/workflows/deploy-pages.yml', 'utf8');
  expect(workflow).toContain("VITE_PUBLIC_SITE_URL: 'https://fresh-teacher.github.io'");
  expect(workflow).toContain("STANDALONE_ASSET_ORIGIN: 'https://freshteachers.technology'");
  expect(workflow).toContain("VITE_REELPLEXI_ORIGIN: 'https://freshteachers.technology'");
  const config = readFileSync('vite.github-pages.config.ts', 'utf8');
  expect(config).toContain("process.env['VITE_GITHUB_PAGES'] = 'true'");
  expect(config).toContain("process.env['VITE_ADSENSE_STATIC_HEAD'] = 'true'");
  expect(readFileSync('scripts/prepare_github_pages.py', 'utf8')).toContain("PUBLIC_ORIGIN = 'https://fresh-teacher.github.io'");
});

it('keeps the old homepage and class links in the static deployment', () => {
  const paths = githubPagesPaths();
  expect(paths).toContain('/');
  expect(paths).toContain('/entertainment');
  expect(paths).toContain('/p1.html');
  expect(paths).toContain('/baby.html');
  expect(paths.length).toBeLessThanOrEqual(MAX_STATIC_PAGES);
});

it.each(['/freshflix/live', '/freshflix/series', '/freshflix/search', '/freshflix/about', '/freshflix/disclaimer'])(
  'includes the static Fresh TV entry page %s', (path) => {
    expect(githubPagesPaths()).toContain(path);
  },
);

it.each(['/freshflix', '/radio/live', '/freshflix/live', '/freshflix/education/all', '/radio/artists', '/games'])(
  'exports the Entertainment card destination %s for direct static visits', (path) => {
    expect(githubPagesPaths()).toContain(path);
  },
);

it.each(['/radio', '/radio/live', '/radio/discover', '/radio/artists', '/radio/search', '/radio/top-100', '/radio/top10', '/radio/about', '/radio/privacy', '/radio/terms', '/radio/copyright'])(
  'includes the static Fresh Radio entry page %s', (path) => {
    expect(githubPagesPaths()).toContain(path);
  },
);
it.each(['/radio', '/music', '/tv', '/tube', '/freshflix', '/games', '/tube/education/all'])('exports the independent Entertainment destination %s', path => {
  expect(githubPagesPaths()).toContain(path);
});
it.each(['/radio/eddykenzo', '/radio/genres/kadongo-kamu', '/music/eddykenzo', '/music/genres/kadongo-kamu'])('exports the bookmarked redirect path %s', path => {
  expect(githubPagesPaths()).toContain(path);
});
it.each(['/music/about', '/music/privacy', '/music/terms', '/music/copyright'])('exports the public Music information page %s', path => {
  expect(githubPagesPaths()).toContain(path);
});
