export type AppIdentity = 'library' | 'freshflix';

export const appIdentities = {
  library: { name: 'Fresh App', manifest: '/manifest.webmanifest', prefix: 'ft', icon: '', description: 'Lesson notes & past papers' },
  freshflix: { name: 'Fresh TV', manifest: '/freshflix/manifest.webmanifest', prefix: 'freshflix', icon: '/freshflix/icon-192.png', description: 'Luganda movies & series' },
} as const;

export function appIdentityForPath(path: string): AppIdentity {
  return path === '/freshflix' || path.startsWith('/freshflix/') ? 'freshflix' : 'library';
}