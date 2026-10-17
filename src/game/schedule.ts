import { addDays } from './clock';
import type { SaveState } from './state';

type Schedule = SaveState['schedule'];

/** At most this many exercises on a day. */
export const MAX_ACTIVE_EXERCISES = 7;

/** The exercises of `day`: those of the latest entry on or before it. */
export function exercisesOn(schedule: Schedule, day: string): string[] {
  const key = Object.keys(schedule).filter((k) => k <= day).sort().at(-1);
  return key ? schedule[key] : [];
}

/** Applies `fn` to the exercises of `from` and of every later entry; the days before keep theirs. */
function changeFrom(schedule: Schedule, from: string, fn: (ids: string[]) => string[]): Schedule {
  const next = { ...schedule, [from]: exercisesOn(schedule, from) };
  for (const k of Object.keys(next)) if (k >= from) next[k] = fn(next[k]);
  return next;
}

export const addFrom = (s: Schedule, from: string, id: string) => changeFrom(s, from, (ids) => (ids.includes(id) ? ids : [...ids, id]));
export const removeFrom = (s: Schedule, from: string, id: string) => changeFrom(s, from, (ids) => ids.filter((x) => x !== id));
export const replaceFrom = (s: Schedule, from: string, old: string, id: string) => changeFrom(s, from, (ids) => ids.map((x) => (x === old ? id : x)));

/** Applies `fn` to the exercises of `day` only: the day after keeps the exercises it had. */
function changeOn(schedule: Schedule, day: string, fn: (ids: string[]) => string[]): Schedule {
  const next = addDays(day, 1);
  const kept = { ...schedule, [next]: exercisesOn(schedule, next) };
  return { ...kept, [day]: fn(exercisesOn(kept, day)) };
}

export const setOn = (s: Schedule, day: string, id: string, on: boolean) =>
  changeOn(s, day, (ids) => (on ? (ids.includes(id) ? ids : [...ids, id]) : ids.filter((x) => x !== id)));
export const replaceOn = (s: Schedule, day: string, old: string, id: string) => changeOn(s, day, (ids) => ids.map((x) => (x === old ? id : x)));

/** Whether today or a day to come has more than the maximum of exercises. */
export function tooManyActive(state: SaveState, today: string): boolean {
  const days = [today, ...Object.keys(state.schedule).filter((k) => k > today)];
  return days.some((d) => exercisesOn(state.schedule, d).length > MAX_ACTIVE_EXERCISES);
}
