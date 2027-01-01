import { describe, expect, it } from 'vitest';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

// The GitHub Pages build has no Lovable Cloud settings, so the sign-in middleware
// must stay behind an environment guard or prerendering /games fails the deploy.
describe('startup sign-in middleware', () => {
  const source = () => readFile(join(process.cwd(), 'src/start.ts'), 'utf8');

  it('attaches the sign-in middleware only when the Cloud settings are present', async () => {
    const file = await source();
    expect(file).toContain('attachSupabaseAuth');
    expect(file).toMatch(/VITE_SUPABASE_URL[\s\S]*VITE_SUPABASE_PUBLISHABLE_KEY/);
    expect(file).toMatch(/\.\.\.\(\s*\w+\s*\?\s*\{\s*functionMiddleware:\s*\[attachSupabaseAuth\]\s*\}/);
  });

  it('keeps the error and cross-site middleware unconditional', async () => {
    const file = await source();
    expect(file).toMatch(/requestMiddleware:\s*\[errorMiddleware,\s*csrfMiddleware\]/);
  });
});
