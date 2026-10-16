export const STATE_VERSION = 2;

/** A timed exercise: each set lasts `seconds`, and the player does as many good reps as they can in that time. */
export interface Exercise {
  id: string;
  name: string;
  /** A short how-to shown while the exercise runs. */
  instruction: string;
  sets: number;
  /** Length of one set. */
  seconds: number;
  /** Rest between two sets, in seconds. */
  restSeconds: number;
  /** Paused exercises stay in the list but are left out of today's exercises. */
  active: boolean;
}

/** A day with at least one exercise validated. */
export interface DayRecord {
  /** Exercises validated that day, each once, in the order they were first validated. */
  done: string[];
  /** Chests earned that day (1 to 3). */
  chests: number;
}

export interface SaveState {
  version: typeof STATE_VERSION;
  exercises: Exercise[];
  /** Days with an exercise validated, by day key ("YYYY-MM-DD"). */
  days: Record<string, DayRecord>;
  /** The day the app was first opened: the path starts there. */
  firstDay: string | null;
}

export const createInitialState = (): SaveState => ({ version: STATE_VERSION, exercises: [], days: {}, firstDay: null });
