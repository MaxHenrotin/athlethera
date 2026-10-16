import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useStore } from 'zustand';
import type { AppStores } from '../app/bootstrap';
import { dayKey } from '../game/clock';
import type { SaveStoreState } from './saveStore';
import type { UiState } from './uiStore';

const AppContext = createContext<AppStores | null>(null);

export function StoreProvider({ value, children }: { value: AppStores; children: ReactNode }) {
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppStores {
  const v = useContext(AppContext);
  if (!v) throw new Error('useApp must be used inside <StoreProvider>');
  return v;
}

/** Selectors must return stable values (state fields or primitives). */
export const useSave = <T,>(selector: (s: SaveStoreState) => T): T => useStore(useApp().save, selector);
export const useUi = <T,>(selector: (s: UiState) => T): T => useStore(useApp().ui, selector);

/** Today's day key, re-read every 30 s so the app moves to the next day at midnight. */
export function useToday(): string {
  const { clock } = useApp();
  const [today, setToday] = useState(() => dayKey(clock.now()));
  useEffect(() => {
    const id = setInterval(() => setToday(dayKey(clock.now())), 30_000);
    return () => clearInterval(id);
  }, [clock]);
  return today;
}
