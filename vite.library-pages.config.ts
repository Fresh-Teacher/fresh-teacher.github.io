// Opt-in recovery export; production-owned publishing files remain unchanged.
import { defineConfig } from '@lovable.dev/vite-tanstack-config';
import { libraryPagesPaths } from './scripts/library-pages-config';

process.env['VITE_PUBLIC_SITE_URL'] = 'https://fresh-teacher.github.io';
process.env['VITE_LIBRARY_DOCUMENT_PAGES'] = 'true';

export default defineConfig({
  nitro: false,
  tanstackStart: {
    server: { entry: 'server' },
    pages: libraryPagesPaths().map(path => ({ path })),
    prerender: { enabled: true, autoStaticPathsDiscovery: false, crawlLinks: false, failOnError: true, concurrency: 2 },
    spa: { enabled: true, maskPath: '/_shell' },
  },
});