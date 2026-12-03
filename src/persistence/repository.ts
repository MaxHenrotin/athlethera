import { COSTUMES } from '../game/costumes';
import { dayFish } from '../game/fish';
import { MAX_FREEZES } from '../game/freeze';
import { MILESTONES } from '../game/milestones';
import { MAX_ACTIVE_EXERCISES } from '../game/schedule';
import { createInitialState, STATE_VERSION, THEMES, type DayRecord, type Exercise, type Goal, type Open, type Reward, type SaveState } from '../game/state';

/** A save written by a newer app version: never treat it as empty, never overwrite it. */
export class UnsupportedSaveVersionError extends Error {
  constructor(public readonly version: number) {
    super(`Save version ${version} is newer than this app supports (${STATE_VERSION})`);
    this.name = 'UnsupportedSaveVersionError';
  }
}

/** Read failures must reject: resolving with a fresh state would let the next write wipe the save. */
export interface SaveRepository {
  load(): Promise<SaveState>;
  /** Atomic read-modify-write. `fn` returns the new state, or null to leave storage untouched. Resolves with the resulting state. */
  update(fn: (state: SaveState) => SaveState | null): Promise<SaveState>;
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isStr = (v: unknown): v is string => typeof v === 'string';
const isStrList = (v: unknown): v is string[] => Array.isArray(v) && v.every(isStr);

const isExercise = (v: unknown): v is Exercise =>
  isObj(v) && isStr(v.id) && isStr(v.name) && isStr(v.instruction) && isNum(v.sets) && isNum(v.seconds)
  && isNum(v.restSeconds) && isNum(v.addedAt) && (v.replaces === null || isStr(v.replaces));

const isDayRecord = (v: unknown): v is DayRecord => isObj(v) && isStrList(v.done);

const isReward = (v: unknown): v is Reward =>
  isObj(v) && isStr(v.day) && isStr(v.id) && typeof v.first === 'boolean' && isNum(v.fish) && isNum(v.goal) && isNum(v.milestone);

const isOpen = (v: unknown): v is Open => isObj(v) && isNum(v.at) && typeof v.acted === 'boolean';

const objects = (v: unknown) => (Array.isArray(v) ? v.filter(isObj) : []);

/** Version 1 to 2: exercises counted in reps are dropped, the time per set moves from `amount` to `seconds`. */
const fromV1 = (raw: Record<string, unknown>) =>
  ({ ...raw, exercises: objects(raw.exercises).filter((e) => e.kind === 'time').map((e) => ({ ...e, seconds: e.amount })) });

/** Version 2 to 3: every exercise is in the list, and the active ones (7 at most) are on every day since the first one. */
function fromV2(raw: Record<string, unknown>) {
  const exercises = objects(raw.exercises);
  const active = exercises.filter((e) => e.active === true).map((e) => e.id).slice(0, MAX_ACTIVE_EXERCISES);
  return {
    ...raw,
    exercises: exercises.map((e, i) => ({ ...e, addedAt: i })),
    list: exercises.map((e) => e.id),
    schedule: isStr(raw.firstDay) && active.length ? { [raw.firstDay]: active } : {},
  };
}

/** Version 3 to 4: no version is known to replace another, and nothing was planned for today yet. */
const fromV3 = (raw: Record<string, unknown>) => ({ ...raw, exercises: objects(raw.exercises).map((e) => ({ ...e, replaces: null })) });

/** Copies only the current fields, so nothing left from an older version stays in the save. */
const exercise = ({ id, name, instruction, sets, seconds, reps, restSeconds, addedAt, replaces, illustration, prescribed }: Exercise): Exercise => ({
  id, name, instruction, sets, seconds, ...(isNum(reps) ? { reps } : {}), restSeconds, addedAt, replaces,
  ...(isStr(illustration) ? { illustration } : {}), ...(prescribed === true ? { prescribed } : {}),
});
const GOALS: Goal[] = ['rehab', 'strength', 'mobility', 'habit'];
/**
 * Version 5 to 6 needs no step of its own: copying only `done` drops the chests each day used to record. Version 6 to
 * 7: no goal was reached yet (`goal` false). Version 9 to 10: no exercise was stopped because of pain.
 */
const dayRecord = ({ done, goal, pain }: DayRecord): DayRecord =>
  ({ done, goal: goal === true, pain: Array.isArray(pain) ? pain.filter((id) => isStr(id) && done.includes(id)) : [] });

/** Validates unknown stored data, from this version or an older one. Anything unreadable is dropped (a fresh state if
 *  nothing is left); a newer version throws. */
export function migrate(stored: unknown): SaveState {
  if (!isObj(stored) || !isNum(stored.version)) return createInitialState();
  if (stored.version > STATE_VERSION) throw new UnsupportedSaveVersionError(stored.version);
  let raw = stored;
  if (stored.version === 1) raw = fromV1(raw);
  if (stored.version <= 2) raw = fromV2(raw);
  if (stored.version <= 3) raw = fromV3(raw);
  const exercises = (Array.isArray(raw.exercises) ? raw.exercises : []).filter(isExercise).map(exercise);
  const known = (ids: string[]) => ids.filter((id) => exercises.some((e) => e.id === id));
  const entries = (v: unknown) => (isObj(v) ? Object.entries(v) : []);
  const days: SaveState['days'] = Object.fromEntries(entries(raw.days).flatMap(([k, d]) => (isDayRecord(d) ? [[k, dayRecord(d)]] : [])));
  // Before version 7 there were no fish: a save is credited with what its days' exercises would have paid.
  const costumes = Array.isArray(raw.costumes) ? COSTUMES.filter((c) => (raw.costumes as unknown[]).includes(c)) : [];
  const fish = stored.version < 7 ? Object.values(days).reduce((sum, d) => sum + dayFish(d.done.length), 0)
    : isNum(raw.fish) && raw.fish >= 0 ? Math.floor(raw.fish) : 0;
  return {
    version: STATE_VERSION,
    // Before version 9 the app had one way to use it, on your own.
    mode: stored.version < 9 ? 'solo' : raw.mode === 'patient' || raw.mode === 'solo' ? raw.mode : null,
    goal: GOALS.find((g) => g === raw.goal) ?? null,
    physio: isObj(raw.physio) && isStr(raw.physio.name) && isStr(raw.physio.practice) ? { name: raw.physio.name, practice: raw.physio.practice } : null,
    stageNotes: Object.fromEntries(entries(raw.stageNotes).flatMap(([k, n]) =>
      (isObj(n) && isStr(n.name) && isStr(n.note) ? [[k, { name: n.name, note: n.note }]] : []))),
    exercises,
    list: Array.isArray(raw.list) ? known(raw.list.filter(isStr)) : [],
    schedule: Object.fromEntries(entries(raw.schedule).flatMap(([k, ids]) => (isStrList(ids) ? [[k, known(ids)]] : []))),
    days,
    firstDay: isStr(raw.firstDay) ? raw.firstDay : null,
    planned: isObj(raw.planned) && isStr(raw.planned.day) && isStrList(raw.planned.ids) ? { day: raw.planned.day, ids: known(raw.planned.ids) } : null,
    rulesSeen: raw.rulesSeen === true,
    fish,
    // Version 7 had no ice blocks and no badges.
    freezes: isNum(raw.freezes) ? Math.max(0, Math.min(MAX_FREEZES, Math.floor(raw.freezes))) : 0,
    frozen: isStrList(raw.frozen) ? raw.frozen : Array.isArray(raw.frozen) ? raw.frozen.filter(isStr) : [],
    milestones: Array.isArray(raw.milestones) ? MILESTONES.filter((m) => (raw.milestones as unknown[]).includes(m)) : [],
    // Version 10 had no theme. The floating islands ('islands') are gone: they read as the floes.
    theme: THEMES.find((t) => t === raw.theme) ?? 'floes',
    // Version 11 had no chest: each exercise's fish were paid at once.
    chest: Array.isArray(raw.chest) ? raw.chest.filter(isReward).map(({ day, id, first, fish, goal, milestone }) => ({ day, id, first, fish, goal, milestone })) : [],
    // Version 12 had no costumes and recorded no opens.
    costumes,
    costume: costumes.find((c) => c === raw.costume) ?? null,
    opens: (Array.isArray(raw.opens) ? raw.opens : []).filter(isOpen).map(({ at, acted }) => ({ at, acted })),
  };
}
