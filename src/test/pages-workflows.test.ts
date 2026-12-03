import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { expect, it } from 'vitest';

// Validate executable workflow settings, not rendered UI or text snapshots.
function workflow(name: string) {
  return parse(readFileSync(`.github/workflows/${name}.yml`, 'utf8'));
}

it('requires manual deployment and offers the document recovery export', () => {
  const deploy = workflow('deploy-pages');
  expect(Object.keys(deploy.on)).toEqual(['workflow_dispatch']);
  expect(deploy.on.workflow_dispatch.inputs.export.options).toEqual(['standard', 'recovery']);
  expect(deploy.on.workflow_dispatch.inputs.export.default).toBe('recovery');
  const build = deploy.jobs.build.steps.find((step: { env?: { EXPORT_MODE?: string } }) => step.env?.EXPORT_MODE);
  expect(build.run).toContain('recovery) bun run build:pages:recovery');
  expect(build.run).toContain('standard) bun run build:pages');
});

it('uploads only static client files after a successful build', () => {
  const deploy = workflow('deploy-pages');
  expect(deploy.jobs.deploy.needs).toBe('build');
  expect(deploy.jobs.build.env.VITE_PUBLIC_SITE_URL).toBe('https://fresh-teacher.github.io');
  const upload = deploy.jobs.build.steps.find((step: { uses?: string }) => step.uses === 'actions/upload-pages-artifact@v3');
  expect(upload.with.path).toBe('dist/client');
  expect(deploy.jobs.deploy.environment.name).toBe('github-pages');
});

it('does not expose a TMDB key to the static build', () => {
  const deploy = workflow('deploy-pages');
  expect(deploy.jobs.build.env.VITE_MOVIE_DATA_ORIGIN).toBe('${{ vars.VITE_MOVIE_DATA_ORIGIN }}');
  const text = JSON.stringify(deploy);
  expect(text).not.toContain('TMDB_API_KEY');
  expect(text).not.toContain('secrets.TMDB');
});

it('requires an explicit remix source and keeps sync separate from publishing', () => {
  const sync = workflow('sync-from-lovable');
  const checkout = sync.jobs.sync.steps.find((step: { with?: { path?: string } }) => step.with?.path === 'source');
  expect(checkout.with.repository).toBe('${{ inputs.source_repository || vars.LOVABLE_SOURCE_REPOSITORY }}');
  expect(checkout.with['persist-credentials']).toBe(false);
  expect(sync.jobs.sync.steps.some((step: { env?: { SOURCE_REPOSITORY?: string } }) => step.env?.SOURCE_REPOSITORY)).toBe(true);
  expect(JSON.stringify(sync)).not.toContain('actions/deploy-pages');
});