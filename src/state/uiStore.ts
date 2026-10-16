import { createStore } from 'zustand/vanilla';

export type Tab = 'path' | 'exercises';

/** A full-screen step over the tabs. */
export type Overlay =
  /** Today's exercises; `cancelled` names the exercise just cancelled because the player left the app. */
  | { screen: 'today'; cancelled?: string }
  | { screen: 'run'; id: string }
  /** A run just finished: the chests it earned, and whether the exercise was already validated today. */
  | { screen: 'done'; id: string; chests: number; again: boolean };

export type UiState = {
  tab: Tab;
  overlay: Overlay | null;
  /** The exercise open in the editor ('new' for a new one). */
  editing: string | null;
  setTab(tab: Tab): void;
  setOverlay(overlay: Overlay | null): void;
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
