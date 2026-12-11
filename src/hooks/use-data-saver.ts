import { useSyncExternalStore } from 'react';

/** Low-data TV mode: on by default so metered mobile bundles are protected unless the viewer opts into full quality. */
const KEY = 'freshflix-data-saver';
const listeners = new Set<() => void>();
const read = () => { try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; } };
export function setDataSaver(on: boolean) {
  try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* private mode */ }
  listeners.forEach(listener => listener());
}
export function useDataSaver() {
  return useSyncExternalStore(cb => { listeners.add(cb); return () => listeners.delete(cb); }, read, () => true);
}
