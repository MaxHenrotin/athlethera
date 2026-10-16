import { createStore, type StoreApi } from 'zustand/vanilla';
import { dayKey, type Clock } from '../game/clock';
import { moveExercise, removeExercise, saveExercise } from '../game/exercises';
import { completeSet, previousExercise, skipExercise, startSession } from '../game/session';
import { createInitialState, type Exercise, type SaveState } from '../game/state';
import { UnsupportedSaveVersionError, type SaveRepository } from '../persistence/repository';

/** Why the save cannot be used (shown by the storage error screen). */
export type StorageError = 'read' | 'write' | 'newer-version';

export type SaveStoreState = {
  status: 'loading' | 'ready' | 'error';
  error: StorageError | null;
  save: SaveState;
  init(): Promise<void>;
  saveExercise(e: Exercise): Promise<void>;
  removeExercise(id: string): Promise<void>;
  moveExercise(id: string, delta: -1 | 1): Promise<void>;
  startSession(): Promise<void>;
  completeSet(): Promise<void>;
  skipExercise(): Promise<void>;
  previousExercise(): Promise<void>;
};

/** The save, backed by a repository: every change is one atomic read-modify-write, so a failed write loses nothing. */
export function createSaveStore(deps: { repo: SaveRepository; clock: Clock }): StoreApi<SaveStoreState> {
  const { repo, clock } = deps;
  const fail = (e: unknown, kind: 'read' | 'write') =>
    store.setState({ status: 'error', error: e instanceof UnsupportedSaveVersionError ? 'newer-version' : kind });

  async function change(fn: (s: SaveState) => SaveState | null): Promise<void> {
    try {
      store.setState({ save: await repo.update(fn), status: 'ready', error: null });
    } catch (e) {
      fail(e, 'write');
    }
  }
  const withNow = (fn: (s: SaveState, now: number) => SaveState) => () => change((s) => fn(s, clock.now()));

  const store = createStore<SaveStoreState>()(() => ({
    status: 'loading',
    error: null,
    save: createInitialState(),
    async init() {
      try {
        await repo.load();
      } catch (e) {
        fail(e, 'read');
        return;
      }
      await change((s) => (s.firstDay ? null : { ...s, firstDay: dayKey(clock.now()) }));
    },
    saveExercise: (e) => change((s) => saveExercise(s, e)),
    removeExercise: (id) => change((s) => removeExercise(s, id)),
    moveExercise: (id, delta) => change((s) => moveExercise(s, id, delta)),
    startSession: withNow(startSession),
    completeSet: withNow(completeSet),
    skipExercise: withNow(skipExercise),
    previousExercise: withNow(previousExercise),
  }));
  return store;
}
