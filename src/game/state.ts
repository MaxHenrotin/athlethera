export const STATE_VERSION = 8;

/**
 * One version of a timed exercise: each set lasts `seconds`, and the player does as many good reps as they can in that
 * time. A version never changes: editing an exercise saves a new version, so past days keep the one they had.
 */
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
  /** When the exercise was first added; its later versions keep it. The list is sorted on it. */
  addedAt: number;
  /** The version this one replaced, when it was saved by editing an exercise. */
  replaces: string | null;
}

/** A day with at least one exercise validated. */
export interface DayRecord {
  /** Exercises validated that day, each once, in the order they were first validated. */
  done: string[];
  /** Whether that day's goal was reached (every exercise of the day done): its chest opened, once. */
  goal: boolean;
}

export interface SaveState {
  version: typeof STATE_VERSION;
  /** Every version ever saved, deleted and replaced ones included: past days still show them. */
  exercises: Exercise[];
  /** The exercises of the Exercises tab, active or paused (their current versions). */
  list: string[];
  /** The exercises of each day: a day gets the entry with the latest key on or before it. */
  schedule: Record<string, string[]>;
  /** Days with an exercise validated, by day key ("YYYY-MM-DD"). */
  days: Record<string, DayRecord>;
  /** The day the app was first opened: the path starts there. */
  firstDay: string | null;
  /** Today's exercises as planned before the first change made today; only these can never leave today. */
  planned: { day: string; ids: string[] } | null;
  /** Whether the rules were ever opened: until then, the streak wears a blue "!". */
  rulesSeen: boolean;
  /** The fish the player has, earned by exercises and chests, to spend in the shop. */
  fish: number;
  /** Ice blocks held (0 to 2): each covers one missed day so the streak holds. */
  freezes: number;
  /** The missed days an ice block covered, in order. */
  frozen: string[];
  /** The streak milestones reached (3, 7, 14, 30, 50, 100 days), each badge earned once. */
  milestones: number[];
}

export const createInitialState = (): SaveState =>
  ({ version: STATE_VERSION, exercises: [], list: [], schedule: {}, days: {}, firstDay: null, planned: null, rulesSeen: false, fish: 0, freezes: 0, frozen: [], milestones: [] });
