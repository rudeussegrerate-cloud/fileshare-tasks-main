import React, { createContext, useContext, useMemo, useState } from 'react';
import type { Nav } from '../types';

interface NavCtx {
  nav: Nav;
  go: (nav: Nav) => void;
}

const NavContext = createContext<NavCtx | null>(null);

export function NavProvider({ children }: { children: React.ReactNode }) {
  const [nav, setNav] = useState<Nav>({ page: 'dashboard', mailFilter: 'all' });
  const value = useMemo(() => ({ nav, go: setNav }), [nav]);
  return <NavContext.Provider value={value}>{children}</NavContext.Provider>;
}

export function useNav(): NavCtx {
  const ctx = useContext(NavContext);
  if (!ctx) throw new Error('useNav doit être utilisé dans NavProvider');
  return ctx;
}
