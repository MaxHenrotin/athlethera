import { createStore } from 'zustand/vanilla';

export type Tab = 'path' | 'exercises';

export type UiState = {
  tab: Tab;
  /** A full-screen step over the tabs: the running session, or the end of today's session. */
  overlay: 'session' | 'end' | null;
  /** The exercise open in the editor ('new' for a new one). */
  editing: string | null;
  setTab(tab: Tab): void;
  setOverlay(overlay: UiState['overlay']): void;
  edit(id: string | null): void;
};

export const createUiStore = () =>
  createStore<UiState>()((set) => ({
    tab: 'path',
    overlay: null,
    editing: null,
    setTab: (tab) => set({ tab }),
    setOverlay: (overlay) => set({ overlay }),
    edit: (editing) => set({ editing }),
  }));
