import { createStore, get, update, type UseStore } from 'idb-keyval';
import type { SaveState } from '../game/state';
import { migrate, type SaveRepository } from './repository';

const KEY = 'state';

export class IndexedDbRepository implements SaveRepository {
  private store: UseStore;
  constructor(dbName = 'athlethera') {
    this.store = createStore(dbName, 'kv');
  }
  async load(): Promise<SaveState> {
    // Read errors propagate on purpose (see SaveRepository).
    return migrate(await get(KEY, this.store));
  }
  async update(fn: (state: SaveState) => SaveState | null): Promise<SaveState> {
    let result!: SaveState;
    // One readwrite transaction: concurrent tabs are serialised by IndexedDB.
    await update(
      KEY,
      (raw) => {
        const current = migrate(raw);
        const next = fn(current);
        result = next ?? current;
        return next ?? raw;
      },
      this.store,
    );
    return result;
  }
}
