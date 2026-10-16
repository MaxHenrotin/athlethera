import type { StoreApi } from 'zustand/vanilla';
import { systemClock, type Clock } from '../game/clock';
import type { SaveRepository } from '../persistence/repository';
import { createSaveStore, type SaveStoreState } from '../state/saveStore';
import { createUiStore, type UiState } from '../state/uiStore';

export type AppStores = {
  save: StoreApi<SaveStoreState>;
  ui: StoreApi<UiState>;
  clock: Clock;
  /** Where the day's chests are collected. */
  athlepolisUrl: string;
};

export function createAppStores(opts: { repo: SaveRepository; clock?: Clock; athlepolisUrl: string }): AppStores {
  const clock = opts.clock ?? systemClock;
  return { save: createSaveStore({ repo: opts.repo, clock }), ui: createUiStore(), clock, athlepolisUrl: opts.athlepolisUrl };
}
