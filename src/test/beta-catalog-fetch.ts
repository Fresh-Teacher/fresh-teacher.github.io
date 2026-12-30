import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { afterAll, beforeAll, vi } from 'vitest';

// Model Vite's static JSON asset requests without needing a running server.
export function mockBetaCatalogFetch() {
  let restore: (() => void) | undefined;
  beforeAll(() => {
    const original = globalThis.fetch;
    const spy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = new URL(String(input), 'http://localhost:8080').pathname;
      const match = url.match(/^\/src\/data\/new-documents\/([a-z0-9-]+)\.json(?:\?.*)?$/);
      if (!match) return original(input, init);
      const text = await readFile(resolve('src/data/new-documents', `${match[1]}.json`), 'utf8');
      return new Response(text, { headers: { 'Content-Type': 'application/json' } });
    });
    restore = () => spy.mockRestore();
  });
  afterAll(() => restore?.());
}