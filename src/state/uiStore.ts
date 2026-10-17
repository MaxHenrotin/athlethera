import { createStore } from 'zustand/vanilla';

export type Tab = 'path' | 'exercises';

/** A full-screen step over the tabs. */
export type Overlay =
  /** A run of `id`, started from the pond of `day`. */
  | { screen: 'run'; id: string; day: string }
  /** A run just finished: the chests it earned, and why it earned none when it changed nothing. */
  | { screen: 'done'; id: string; chests: number; outcome: 'counts' | 'again' | 'otherDay' };

export type UiState = {
  tab: Tab;
  overlay: Overlay | null;
  /** The exercise open in the editor ('new' for a new one). */
  editing: string | null;
  /** A message over the path, until the next tap: the run just cancelled because the player left the app. */
  notice: string | null;
  setTab(tab: Tab): void;
  setOverlay(overlay: Overlay | null): void;
  edit(id: string | null): void;
  setNotice(notice: string | null): void;
};

export const createUiStore = () =>
  createStore<UiState>()((set) => ({
    tab: 'path',
    overlay: null,
    editing: null,
    notice: null,
    setTab: (tab) => set({ tab }),
    setOverlay: (overlay) => set({ overlay }),
    edit: (editing) => set({ editing }),
    setNotice: (notice) => set({ notice }),
  }));
