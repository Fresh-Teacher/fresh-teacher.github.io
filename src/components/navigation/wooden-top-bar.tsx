import type { ReactNode } from 'react';

/** Shared presentation only; each section owns its menu, search and theme actions. */
export function WoodenTopBar({ menu, brand, actions, fixed = false }: {
  menu: ReactNode;
  brand: ReactNode;
  actions: ReactNode;
  fixed?: boolean;
}) {
  return <header className={`library-appbar wooden-top-bar${fixed ? ' wooden-top-bar-fixed' : ''}`}>
    {menu}
    {brand}
    <div className="library-appbar-actions">{actions}</div>
  </header>;
}