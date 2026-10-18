import { createStore } from 'zustand/vanilla';

export type Tab = 'path' | 'exercises';

/** A full-screen step over the tabs. */
export type Overlay =
  /** A run of `id`, started from the island of `day`. */
  | { screen: 'run'; id: string; day: string }
  /** A run just finished: whether it counted, and why not when it changed nothing. */
  | { screen: 'done'; id: string; outcome: 'counts' | 'again' | 'otherDay' };

export type UiState = {
  tab: Tab;
  overlay: Overlay | null;
  /** The exercise open in the editor ('new' for a new one). */
  editing: string | null;
  /** A message over the path, until the next tap: the run just cancelled because the player left the app. */
  notice: string | null;
  /**
   * What the last run earned, which the path plays once: the exercise's plant growing on its day's island, its `chest`
   * flying to the top bar (none once today's 3 are earned), and the streak going up when it was the day's `first`.
   */
  rewards: { day: string; id: string; first: boolean; chest: boolean } | null;
  setTab(tab: Tab): void;
  setOverlay(overlay: Overlay | null): void;
  edit(id: string | null): void;
  setNotice(notice: string | null): void;
  setRewards(rewards: UiState['rewards']): void;
};

export const createUiStore = () =>
  createStore<UiState>()((set) => ({
    tab: 'path',
    overlay: null,
    editing: null,
    notice: null,
    rewards: null,
    setTab: (tab) => set({ tab }),
    setOverlay: (overlay) => set({ overlay }),
    edit: (editing) => set({ editing }),
    setNotice: (notice) => set({ notice }),
    setRewards: (rewards) => set({ rewards }),
  }));
