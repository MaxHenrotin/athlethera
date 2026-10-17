import { addDays, dayKey } from './clock';
import { addFrom, exercisesOn, MAX_ACTIVE_EXERCISES, removeFrom, replaceFrom, tooManyActive } from './schedule';
import type { Exercise, SaveState } from './state';

const inRange = (n: number, min: number, max: number) => Number.isInteger(n) && n >= min && n <= max;

/** Why the exercise cannot be saved, or null when it can. */
export function exerciseError(e: Exercise): string | null {
  if (!e.name.trim()) return 'Give the exercise a name.';
  if (!inRange(e.sets, 1, 20)) return 'Sets: from 1 to 20.';
  if (!inRange(e.seconds, 1, 999)) return 'Seconds: from 1 to 999.';
  if (!inRange(e.restSeconds, 0, 600)) return 'Rest: from 0 to 600 seconds.';
  return null;
}

/** Why a changed list cannot be saved (too many exercises today or on a day to come), or null when it can. */
export const limitError = (changed: SaveState, today: string): string | null =>
  tooManyActive(changed, today) ? `${MAX_ACTIVE_EXERCISES} active exercises at most.` : null;

/**
 * Saves a new exercise, or a new version of `replaces`. It joins today's exercises when `applyToday` is set, otherwise
 * tomorrow's. An exercise already done today is never replaced today, so editing it cannot earn a second chest.
 */
export function saveExercise(state: SaveState, e: Exercise, replaces: string | null, today: string, applyToday: boolean): SaveState {
  const clean = { ...e, name: e.name.trim(), instruction: e.instruction.trim() };
  const doneToday = !!replaces && !!state.days[today]?.done.includes(replaces);
  const from = applyToday && !doneToday ? today : addDays(today, 1);
  return {
    ...state,
    exercises: [...state.exercises, clean],
    list: replaces ? state.list.map((x) => (x === replaces ? e.id : x)) : [...state.list, e.id],
    schedule: replaces ? replaceFrom(state.schedule, from, replaces, e.id) : addFrom(state.schedule, from, e.id),
  };
}

/** Pausing takes effect tomorrow, so today keeps its exercises; bringing an exercise back takes effect today. */
export function setActive(state: SaveState, id: string, active: boolean, today: string): SaveState {
  const schedule = active ? addFrom(state.schedule, today, id) : removeFrom(state.schedule, addDays(today, 1), id);
  return { ...state, schedule };
}

/** Whether the exercise was first added today (its later versions keep the day it was first added). */
export function addedToday(state: SaveState, id: string, today: string): boolean {
  const e = state.exercises.find((x) => x.id === id);
  return !!e && dayKey(e.addedAt) === today;
}

/**
 * Takes the exercise out of the list and of the days from tomorrow on; past days keep it. Today keeps it too, unless
 * it was added today and not done yet: then it leaves today as well.
 */
export function removeExercise(state: SaveState, id: string, today: string): SaveState {
  const fresh = addedToday(state, id, today) && !state.days[today]?.done.includes(id);
  return { ...state, list: state.list.filter((x) => x !== id), schedule: removeFrom(state.schedule, fresh ? today : addDays(today, 1), id) };
}

export interface ListedExercise {
  exercise: Exercise;
  /** In tomorrow's exercises: a paused exercise leaves them first. */
  active: boolean;
  /** Paused, but still in today's exercises. */
  pausedFromTomorrow: boolean;
  /** First added today and not done yet: deleting it takes it out of today too. */
  newToday: boolean;
}

/** The Exercises tab: the active exercises, newest first, then the paused ones. */
export function exerciseList(state: SaveState, today: string): ListedExercise[] {
  const now = exercisesOn(state.schedule, today);
  const next = exercisesOn(state.schedule, addDays(today, 1));
  return state.list
    .map((id) => state.exercises.find((e) => e.id === id))
    .filter((e): e is Exercise => !!e)
    .map((exercise) => ({
      exercise,
      active: next.includes(exercise.id),
      pausedFromTomorrow: !next.includes(exercise.id) && now.includes(exercise.id),
      newToday: dayKey(exercise.addedAt) === today && !state.days[today]?.done.includes(exercise.id),
    }))
    .sort((x, y) => Number(y.active) - Number(x.active) || y.exercise.addedAt - x.exercise.addedAt);
}
