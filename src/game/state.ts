export const STATE_VERSION = 13;

/**
 * One version of an exercise. A timed one: each set lasts `seconds`, and the player does as many good reps as they can
 * in that time. One counted in reps: each set is `reps` reps, with no countdown, and ends when the player says it is
 * done. A version never changes: editing an exercise saves a new version, so past days keep the one they had.
 */
export interface Exercise {
  id: string;
  name: string;
  /** A short how-to shown while the exercise runs. */
  instruction: string;
  sets: number;
  /** Length of one set; 0 for an exercise counted in reps. */
  seconds: number;
  /** Reps of one set, for an exercise counted in reps (none for a timed one). */
  reps?: number;
  /** Rest between two sets, in seconds. */
  restSeconds: number;
  /** When the exercise was first added; its later versions keep it. The list is sorted on it. */
  addedAt: number;
  /** The version this one replaced, when it was saved by editing an exercise. */
  replaces: string | null;
  /** The picture of the move, from the exercise library (`src/assets/exercises/<name>.svg`). */
  illustration?: string;
  /** Set by the player's physio: the player cannot edit or remove it. */
  prescribed?: boolean;
}

/** What a player training on their own wants to work on, chosen when they start. */
export type Goal = 'rehab' | 'strength' | 'mobility' | 'habit';

/**
 * How the app looks: the path of floes, or a plain list of today's exercises without any game (no path, seal, streak,
 * fish or rewards), for the team to compare the game with no game.
 */
export type Theme = 'floes' | 'plain';
export const THEMES: Theme[] = ['floes', 'plain'];

/**
 * What one exercise earned, kept in the chest until the player opens it: the day it was done and the exercise,
 * whether it was the day's first (the streak went up), its fish, the bonus of the day's goal it reached (0 for none)
 * and the streak badge it earned (0 for none).
 */
export interface Reward {
  day: string;
  id: string;
  first: boolean;
  fish: number;
  goal: number;
  milestone: number;
}

/** A costume for the seal, bought in the shop with fish (`src/assets/mascot/costumes/<name>.svg`). */
export type Costume = 'scarf' | 'bow-tie' | 'sweatband' | 'swim-cap' | 'goggles' | 'medal';

/**
 * One time the player opened the app (`at`, in ms): the app loading, or coming back after a while out of sight. `acted`
 * once an exercise was done before the next open. It measures what the team's tests look for: coming back, and opens
 * that lead to doing something.
 */
export interface Open {
  at: number;
  acted: boolean;
}

/** A stage of a physio's plan, named and explained by the physio, from the day it starts. */
export interface StageNote {
  name: string;
  note: string;
}

/** A day with at least one exercise validated. */
export interface DayRecord {
  /** Exercises validated that day, each once, in the order they were first validated. */
  done: string[];
  /** Whether that day's goal was reached (every exercise of the day done): its chest opened, once. */
  goal: boolean;
  /** The exercises of `done` the player stopped because of pain: they count as done. */
  pain: string[];
}

export interface SaveState {
  version: typeof STATE_VERSION;
  /**
   * How the player uses the app, chosen on the first screen: with a plan from their physio (`patient`), or on their
   * own (`solo`, free to create exercises). Null until chosen.
   */
  mode: 'patient' | 'solo' | null;
  /** What a solo player wants to work on. */
  goal: Goal | null;
  /** The physio who set a patient's plan. */
  physio: { name: string; practice: string } | null;
  /** The stages of a physio's plan, by the day each one starts. */
  stageNotes: Record<string, StageNote>;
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
  /** How the app looks. The rules run the same under every theme: the plain list only hides the game. */
  theme: Theme;
  /** What the exercises earned since the chest was last opened: their fish are paid when it opens. */
  chest: Reward[];
  /** The costumes bought in the shop, in the order they were bought. */
  costumes: Costume[];
  /** The costume the seal wears, one of `costumes`, or none. */
  costume: Costume | null;
  /** Every time the app was opened, oldest first. */
  opens: Open[];
}

export const createInitialState = (): SaveState =>
  ({ version: STATE_VERSION, mode: null, goal: null, physio: null, stageNotes: {}, exercises: [], list: [], schedule: {}, days: {}, firstDay: null, planned: null, rulesSeen: false, fish: 0, freezes: 0, frozen: [], milestones: [], theme: 'floes', chest: [], costumes: [], costume: null, opens: [] });
