import { useEffect, useState } from 'react';
import { useRouterState } from '@tanstack/react-router';

/** Thin bar at the top of the screen while a page change is loading (hidden for quick ones). */
export function RouteProgressBar() {
  const pending = useRouterState({ select: s => s.status === 'pending' });
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!pending) { setVisible(false); return; }
    const timer = window.setTimeout(() => setVisible(true), 150);
    return () => window.clearTimeout(timer);
  }, [pending]);
  if (!visible) return null;
  return <div className="route-progress" role="progressbar" aria-busy="true" aria-label="Loading page" />;
}
