import { createInitialState, STATE_VERSION, type DayRecord, type Exercise, type SaveState } from '../game/state';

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
  && isNum(v.restSeconds) && typeof v.active === 'boolean';

const isDayRecord = (v: unknown): v is DayRecord => isObj(v) && isStrList(v.done) && isNum(v.chests);

/** Version 1 also had exercises counted in reps (dropped) and kept the time per set in `amount`. */
const fromV1 = (v: unknown): unknown => (isObj(v) && v.kind === 'time' ? { ...v, seconds: v.amount } : null);

/** Copies only the current fields, so nothing left from an older version stays in the save. */
const exercise = ({ id, name, instruction, sets, seconds, restSeconds, active }: Exercise): Exercise =>
  ({ id, name, instruction, sets, seconds, restSeconds, active });
const dayRecord = ({ done, chests }: DayRecord): DayRecord => ({ done, chests });

/** Validates unknown stored data, from this version or the previous one. Anything unreadable is dropped (a fresh
 *  state if nothing is left); a newer version throws. */
export function migrate(raw: unknown): SaveState {
  if (!isObj(raw) || !isNum(raw.version)) return createInitialState();
  if (raw.version > STATE_VERSION) throw new UnsupportedSaveVersionError(raw.version);
  const exercises = Array.isArray(raw.exercises) ? raw.exercises.map(raw.version === 1 ? fromV1 : (v) => v) : [];
  const days = isObj(raw.days) ? Object.entries(raw.days) : [];
  return {
    version: STATE_VERSION,
    exercises: exercises.filter(isExercise).map(exercise),
    days: Object.fromEntries(days.flatMap(([k, d]) => (isDayRecord(d) ? [[k, dayRecord(d)]] : []))),
    firstDay: isStr(raw.firstDay) ? raw.firstDay : null,
  };
}
