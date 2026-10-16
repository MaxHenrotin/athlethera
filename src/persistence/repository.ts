import { createInitialState, STATE_VERSION, type DayRecord, type Exercise, type SaveState, type Session } from '../game/state';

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
  isObj(v) && isStr(v.id) && isStr(v.name) && isStr(v.instruction) && (v.kind === 'reps' || v.kind === 'time')
  && isNum(v.sets) && isNum(v.amount) && isNum(v.restSeconds) && typeof v.active === 'boolean';

const isDayRecord = (v: unknown): v is DayRecord =>
  isObj(v) && isNum(v.finishedAt) && isNum(v.chests) && isStrList(v.done) && isStrList(v.skipped);

const isSession = (v: unknown): v is Session =>
  isObj(v) && isStr(v.day) && isStrList(v.queue) && isNum(v.index) && isNum(v.setsDone) && isStrList(v.done) && isStrList(v.skipped);

/** Validates unknown stored data. Anything unreadable is dropped (a fresh state if nothing is left); a newer version throws. */
export function migrate(raw: unknown): SaveState {
  if (!isObj(raw) || !isNum(raw.version)) return createInitialState();
  if (raw.version > STATE_VERSION) throw new UnsupportedSaveVersionError(raw.version);
  return {
    version: STATE_VERSION,
    exercises: Array.isArray(raw.exercises) ? raw.exercises.filter(isExercise) : [],
    days: isObj(raw.days) ? Object.fromEntries(Object.entries(raw.days).filter(([, d]) => isDayRecord(d))) as SaveState['days'] : {},
    firstDay: isStr(raw.firstDay) ? raw.firstDay : null,
    session: isSession(raw.session) ? raw.session : null,
  };
}
