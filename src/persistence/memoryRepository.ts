import type { SaveState } from '../game/state';
import { migrate, type SaveRepository } from './repository';

/** The save in memory, for the demo address and for tests. */
export class MemoryRepository implements SaveRepository {
  private data: unknown;
  constructor(initial?: unknown) {
    this.data = structuredClone(initial);
  }
  async load(): Promise<SaveState> {
    return migrate(structuredClone(this.data));
  }
  async update(fn: (state: SaveState) => SaveState | null): Promise<SaveState> {
    // Synchronous read-modify-write: atomic within this JS realm.
    const current = migrate(structuredClone(this.data));
    const next = fn(current);
    if (next) this.data = structuredClone(next);
    return next ?? current;
  }
}
