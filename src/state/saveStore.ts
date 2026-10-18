import { createStore, type StoreApi } from 'zustand/vanilla';
import { dayKey, type Clock } from '../game/clock';
import { removeExercise, saveExercise, setPlan, type Plan } from '../game/exercises';
import { validateExercise } from '../game/run';
import { createInitialState, type Exercise, type SaveState } from '../game/state';
import { UnsupportedSaveVersionError, type SaveRepository } from '../persistence/repository';

/** Why the save cannot be used (shown by the storage error screen). */
export type StorageError = 'read' | 'write' | 'newer-version';

export type SaveStoreState = {
  status: 'loading' | 'ready' | 'error';
  error: StorageError | null;
  save: SaveState;
  init(): Promise<void>;
  /** Saves a new exercise, or a new version of `replaces`, and plans it for today and the next days. */
  saveExercise(e: Exercise, replaces: string | null, plan: Plan): Promise<void>;
  setPlan(id: string, plan: Plan): Promise<void>;
  removeExercise(id: string): Promise<void>;
  /** Records a finished run of the exercise today. */
  validateExercise(id: string): Promise<void>;
  /** Records that the rules were opened, so the streak drops its "!". */
  seeRules(): Promise<void>;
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

  const today = () => dayKey(clock.now());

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
      await change((s) => (s.firstDay ? null : { ...s, firstDay: today() }));
    },
    saveExercise: (e, replaces, plan) => change((s) => saveExercise(s, e, replaces, today(), plan)),
    setPlan: (id, plan) => change((s) => setPlan(s, id, plan, today())),
    removeExercise: (id) => change((s) => removeExercise(s, id, today())),
    validateExercise: (id) => change((s) => validateExercise(s, id, clock.now())),
    seeRules: () => change((s) => (s.rulesSeen ? null : { ...s, rulesSeen: true })),
  }));
  return store;
}
