import { createStore, type StoreApi } from 'zustand/vanilla';
import { openChest, settleChest } from '../game/chest';
import { dayKey, type Clock } from '../game/clock';
import { buyCostume, wearCostume } from '../game/costumes';
import { removeExercise, saveExercise, setPlan, type Plan } from '../game/exercises';
import { buyFreeze, coverMissedDays } from '../game/freeze';
import { markAction, recordOpen } from '../game/opens';
import { validateExercise } from '../game/run';
import { findPlan, startPlan, startSolo } from '../game/start';
import { createInitialState, type Costume, type Exercise, type Goal, type SaveState, type Theme } from '../game/state';
import { UnsupportedSaveVersionError, type SaveRepository } from '../persistence/repository';

/** Why the save cannot be used (shown by the storage error screen). */
export type StorageError = 'read' | 'write' | 'newer-version';

export type SaveStoreState = {
  status: 'loading' | 'ready' | 'error';
  error: StorageError | null;
  save: SaveState;
  /** Loads the save, which records an open. */
  init(): Promise<void>;
  /** Records an open when the player comes back to the app after a while away. */
  reopen(): Promise<void>;
  /** Starts a player who trains on their own, toward their goal. */
  startSolo(goal: Goal): Promise<void>;
  /** Starts a patient on the plan behind their physio's code (nothing happens for a code with no plan). */
  startPlan(code: string): Promise<void>;
  /** Saves a new exercise, or a new version of `replaces`, and plans it for today and the next days. */
  saveExercise(e: Exercise, replaces: string | null, plan: Plan): Promise<void>;
  setPlan(id: string, plan: Plan): Promise<void>;
  removeExercise(id: string): Promise<void>;
  /** Records a finished run of the exercise today, or one stopped because of `pain`; the open it happened in counts. */
  validateExercise(id: string, pain?: boolean): Promise<void>;
  /** Records that the rules were opened, so the streak drops its "!". */
  seeRules(): Promise<void>;
  /** Changes how the app looks. */
  setTheme(theme: Theme): Promise<void>;
  /** Buys an ice block with fish, when the rules allow. */
  buyFreeze(): Promise<void>;
  /** Buys a costume with fish and puts it on, when the rules allow. */
  buyCostume(costume: Costume): Promise<void>;
  /** Puts on a costume the player owns, or takes it off (null). */
  wearCostume(costume: Costume | null): Promise<void>;
  /** Opens the chest: pays the fish of what the exercises earned. */
  openChest(): Promise<void>;
  /**
   * Turns to a new day (on load and each new day): ice blocks cover the missed days before it when that saves the
   * streak, and the chest pays what earlier days left in it.
   */
  turnDay(): Promise<void>;
};

const turnDay = (s: SaveState, today: string) => settleChest(coverMissedDays(s, today), today);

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
      await change((s) => {
        const started = s.firstDay ? s : { ...s, firstDay: today() };
        return recordOpen(turnDay(started, today()), clock.now());
      });
    },
    reopen: () => change((s) => recordOpen(s, clock.now())),
    startSolo: (goal) => change((s) => (s.mode ? null : startSolo(s, goal))),
    startPlan: (code) => change((s) => {
      const plan = findPlan(code);
      return plan && !s.mode ? startPlan(s, plan, today(), clock.now()) : null;
    }),
    saveExercise: (e, replaces, plan) => change((s) => saveExercise(s, e, replaces, today(), plan)),
    setPlan: (id, plan) => change((s) => setPlan(s, id, plan, today())),
    removeExercise: (id) => change((s) => removeExercise(s, id, today())),
    validateExercise: (id, pain) => change((s) => {
      const validated = validateExercise(s, id, clock.now(), pain);
      return validated === s ? null : markAction(validated);
    }),
    seeRules: () => change((s) => (s.rulesSeen ? null : { ...s, rulesSeen: true })),
    setTheme: (theme) => change((s) => (s.theme === theme ? null : { ...s, theme })),
    buyFreeze: () => change((s) => {
      const bought = buyFreeze(s);
      return bought === s ? null : bought;
    }),
    buyCostume: (costume) => change((s) => {
      const bought = buyCostume(s, costume);
      return bought === s ? null : bought;
    }),
    wearCostume: (costume) => change((s) => {
      const worn = wearCostume(s, costume);
      return worn === s ? null : worn;
    }),
    openChest: () => change((s) => {
      const opened = openChest(s);
      return opened === s ? null : opened;
    }),
    turnDay: () => change((s) => {
      const turned = turnDay(s, today());
      return turned === s ? null : turned;
    }),
  }));
  return store;
}
