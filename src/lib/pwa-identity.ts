// Install UI colour theme only; every section installs the same app.
export type AppIdentity = 'library' | 'freshflix';

// One installable app for the whole site: a per-section manifest would scope the app to that
// section, and leaving it (Library ↔ Fresh TV ↔ Radio) would drop the user back into the browser.
export const appIdentity = {
  name: 'Fresh App',
  manifest: '/manifest.webmanifest',
  prefix: 'ft',
  description: 'Library, Fresh TV & Fresh Radio',
} as const;

export const appIdentities: Record<AppIdentity, typeof appIdentity> = { library: appIdentity, freshflix: appIdentity };
