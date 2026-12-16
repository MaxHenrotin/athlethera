import type { StoreApi } from 'zustand/vanilla';
import { systemClock, type Clock } from '../game/clock';
import { demoSave } from '../game/demo';
import { IndexedDbRepository } from '../persistence/indexedDbRepository';
import { MemoryRepository } from '../persistence/memoryRepository';
import type { SaveRepository } from '../persistence/repository';
import { createSaveStore, type SaveStoreState } from '../state/saveStore';
import { createUiStore, type UiState } from '../state/uiStore';

export type AppStores = {
  save: StoreApi<SaveStoreState>;
  ui: StoreApi<UiState>;
  clock: Clock;
};

export function createAppStores(opts: { repo: SaveRepository; clock?: Clock }): AppStores {
  const clock = opts.clock ?? systemClock;
  return { save: createSaveStore({ repo: opts.repo, clock }), ui: createUiStore(), clock };
}

/**
 * Where the save lives for an address. "/?demo" opens on a ready-made history kept in memory: it starts over on each
 * visit and leaves what is saved on the device alone.
 */
export const repositoryFor = (search: string, today: string): SaveRepository =>
  (new URLSearchParams(search).has('demo') ? new MemoryRepository(demoSave(today)) : new IndexedDbRepository());
