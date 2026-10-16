export const STATE_VERSION = 1;

export type ExerciseKind = 'reps' | 'time';

export interface Exercise {
  id: string;
  name: string;
  /** A short how-to shown during the session. */
  instruction: string;
  kind: ExerciseKind;
  sets: number;
  /** Repetitions per set ('reps') or seconds per set ('time'). */
  amount: number;
  /** Rest between two sets, in seconds. */
  restSeconds: number;
  /** Paused exercises stay in the list but are left out of the sessions. */
  active: boolean;
}

/** A finished session: at most one per day. */
export interface DayRecord {
  finishedAt: number;
  /** Chests earned that day (1 to 3). */
  chests: number;
  /** Exercise ids, in session order. */
  done: string[];
  skipped: string[];
}

/** Today's session while it runs; it can be resumed until midnight. */
export interface Session {
  day: string;
  /** The active exercises when the session started, in order. */
  queue: string[];
  /** Position in `queue`; `queue.length` once every exercise is done or skipped. */
  index: number;
  /** Sets validated on the current exercise. */
  setsDone: number;
  done: string[];
  skipped: string[];
}

export interface SaveState {
  version: typeof STATE_VERSION;
  exercises: Exercise[];
  /** Finished sessions by day key ("YYYY-MM-DD"). */
  days: Record<string, DayRecord>;
  /** The day the app was first opened: the path starts there. */
  firstDay: string | null;
  session: Session | null;
}

export const createInitialState = (): SaveState => ({ version: STATE_VERSION, exercises: [], days: {}, firstDay: null, session: null });
