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
   * What the last run earned, which the path plays once: snow piling up on its day's island and, when it was the day's
   * `first` exercise, the ball flying to the streak, which goes up. `fish` is what the exercise paid, `goal` what the
   * chest of the day's goal gave (0 when it did not open), `milestone` the streak badge it earned (0 for none).
   */
  rewards: { day: string; id: string; first: boolean; fish: number; goal: number; milestone: number } | null;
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
