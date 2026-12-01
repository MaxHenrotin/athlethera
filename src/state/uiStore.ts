import { createStore } from 'zustand/vanilla';
import type { Reward } from '../game/state';

export type Tab = 'path' | 'exercises';

/** A full-screen step over the tabs. */
export type Overlay =
  /** A run of `id`, started from the island of `day`. */
  | { screen: 'run'; id: string; day: string }
  /** A run just finished, or stopped because of `pain`: whether it counted, and why not when it changed nothing. */
  | { screen: 'done'; id: string; outcome: 'counts' | 'again' | 'otherDay'; pain: boolean };

export type UiState = {
  tab: Tab;
  overlay: Overlay | null;
  /** The exercise open in the editor ('new' for a new one). */
  editing: string | null;
  /**
   * What the chest just gave, which the path plays once: snow piling up on today's island for each exercise and, when
   * one was the day's first, the ball flying to the streak, which goes up.
   */
  rewards: Reward[] | null;
  setTab(tab: Tab): void;
  setOverlay(overlay: Overlay | null): void;
  edit(id: string | null): void;
  setRewards(rewards: UiState['rewards']): void;
};

export const createUiStore = () =>
  createStore<UiState>()((set) => ({
    tab: 'path',
    overlay: null,
    editing: null,
    rewards: null,
    setTab: (tab) => set({ tab }),
    setOverlay: (overlay) => set({ overlay }),
    edit: (editing) => set({ editing }),
    setRewards: (rewards) => set({ rewards }),
  }));
