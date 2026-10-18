import { dayChests } from './chests';
import { dayKey } from './clock';
import { exercisesOn } from './schedule';
import type { Exercise, SaveState } from './state';
import { todayStreak } from './streak';

/** The countdown before the first set, to get in position. */
export const READY_SECONDS = 3;

/** One countdown of a run. `set` is the set it belongs to, or the one it leads to (ready, rest). */
export interface Phase {
  kind: 'ready' | 'set' | 'rest';
  seconds: number;
  set: number;
}

/** The countdowns of one run of an exercise, played back to back with no way to pause or skip. */
export function phases(e: Exercise): Phase[] {
  const list: Phase[] = [{ kind: 'ready', seconds: READY_SECONDS, set: 1 }];
  for (let set = 1; set <= e.sets; set++) {
    if (set > 1 && e.restSeconds > 0) list.push({ kind: 'rest', seconds: e.restSeconds, set });
    list.push({ kind: 'set', seconds: e.seconds, set });
  }
  return list;
}

/** How long a run of `e` lasts, getting ready aside. */
export const exerciseSeconds = (e: Exercise) =>
  phases(e).reduce((sum, p) => sum + (p.kind === 'ready' ? 0 : p.seconds), 0);

/**
 * What a finished run of `id`, started from `day`'s island, does: it counts, or changes nothing because the exercise is
 * already done today or the run belongs to another day (even for an exercise that is also on today).
 */
export function runOutcome(state: SaveState, id: string, day: string, today: string): 'counts' | 'again' | 'otherDay' {
  if (day !== today || !exercisesOn(state.schedule, today).includes(id)) return 'otherDay';
  return state.days[today]?.done.includes(id) ? 'again' : 'counts';
}

/** Records a finished run on the day of `now`. Only an exercise of that day, not yet validated, earns anything. */
export function validateExercise(state: SaveState, id: string, now: number): SaveState {
  const day = dayKey(now);
  if (runOutcome(state, id, day, day) !== 'counts') return state;
  const done = state.days[day]?.done ?? [];
  const record = { done: [...done, id], chests: dayChests(done.length + 1, todayStreak(state.days, day)) };
  return { ...state, days: { ...state.days, [day]: record } };
}
