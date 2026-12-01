import { dayKey } from './clock';
import { exerciseFish, goalBonus, goalReached } from './fish';
import { newMilestone } from './milestones';
import { exercisesOn } from './schedule';
import type { Exercise, SaveState } from './state';

/** The countdown before the first set, to get in position. */
export const READY_SECONDS = 3;

/** One countdown of a run. `set` is the set it belongs to, or the one it leads to (ready, rest). */
export interface Phase {
  kind: 'ready' | 'set' | 'rest';
  seconds: number;
  set: number;
}

/** The steps of one run of an exercise, back to back. A set counted in reps has no countdown (0 seconds). */
export function phases(e: Exercise): Phase[] {
  const list: Phase[] = [{ kind: 'ready', seconds: READY_SECONDS, set: 1 }];
  for (let set = 1; set <= e.sets; set++) {
    if (set > 1 && e.restSeconds > 0) list.push({ kind: 'rest', seconds: e.restSeconds, set });
    list.push({ kind: 'set', seconds: e.seconds, set });
  }
  return list;
}

/** How long a run of a timed `e` lasts, getting ready aside (only its rests for one counted in reps). */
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

/**
 * Records a finished run on the day of `now`, or one stopped because of `pain`, which counts the same. Only an exercise
 * of that day, not yet validated, earns anything: its fish, the bonus of the day's goal when it was the last exercise of
 * the day still to do, and a streak milestone's badge when it was the day's first. The streak and the badge count at
 * once; what they earned goes into the chest, paid when the player opens it.
 */
export function validateExercise(state: SaveState, id: string, now: number, pain = false): SaveState {
  const day = dayKey(now);
  if (runOutcome(state, id, day, day) !== 'counts') return state;
  const before = state.days[day];
  const done = [...(before?.done ?? []), id];
  const painful = [...(before?.pain ?? []), ...(pain ? [id] : [])];
  const next = { ...state, days: { ...state.days, [day]: { done, goal: before?.goal ?? false, pain: painful } } };
  const reached = !next.days[day].goal && goalReached(next, day);
  const milestone = before ? 0 : newMilestone(next, day);
  const reward = { day, id, first: !before, fish: exerciseFish(done.length), goal: reached ? goalBonus(day) : 0, milestone };
  return {
    ...next,
    days: { ...next.days, [day]: { ...next.days[day], goal: next.days[day].goal || reached } },
    milestones: milestone ? [...state.milestones, milestone] : state.milestones,
    chest: [...state.chest, reward],
  };
}
