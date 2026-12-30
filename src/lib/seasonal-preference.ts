import { useEffect, useState } from 'react';

export const SEASONAL_PREFERENCE_KEY = 'ft-seasonal-decoration';
const CHANGE_EVENT = 'ft-seasonal-decoration-change';
let enabledInSession = true;

function readEnabled() {
  try {
    const saved = localStorage.getItem(SEASONAL_PREFERENCE_KEY);
    if (saved !== null) enabledInSession = saved !== 'off';
  } catch { /* The switch still works when storage is unavailable. */ }
  return enabledInSession;
}

export function setSeasonalEnabled(enabled: boolean) {
  enabledInSession = enabled;
  try { localStorage.setItem(SEASONAL_PREFERENCE_KEY, enabled ? 'on' : 'off'); } catch { /* Session fallback. */ }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function useSeasonalEnabled() {
  // Match server markup; read the visitor's choice only after hydration.
  const [enabled, setEnabled] = useState(true);
  useEffect(() => {
    const sync = () => setEnabled(readEnabled());
    sync();
    window.addEventListener(CHANGE_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(CHANGE_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  return enabled;
}