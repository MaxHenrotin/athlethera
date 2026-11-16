import { addDays } from './clock';
import { exerciseSeconds } from './run';
import { addFrom, exercisesOn, MAX_ACTIVE_EXERCISES, removeFrom, replaceFrom, replaceOn, setOn, tooManyActive } from './schedule';
import type { Exercise, SaveState } from './state';

/** The shortest run an exercise may have, sets and rests together, so a day in the streak always takes a couple of minutes. */
export const MIN_EXERCISE_SECONDS = 120;

const inRange = (n: number, min: number, max: number) => Number.isInteger(n) && n >= min && n <= max;

/** Why the exercise cannot be saved, or null when it can. */
export function exerciseError(e: Exercise): string | null {
  if (!e.name.trim()) return 'Give the exercise a name.';
  if (!inRange(e.sets, 1, 20)) return 'Sets: from 1 to 20.';
  if (e.reps !== undefined) {
    if (!inRange(e.reps, 1, 999)) return 'Reps: from 1 to 999.';
  } else if (!inRange(e.seconds, 1, 999)) return 'Seconds: from 1 to 999.';
  if (!inRange(e.restSeconds, 0, 600)) return 'Rest: from 0 to 600 seconds.';
  // How long reps take is up to the player: only a timed exercise can be held to the 2 minutes.
  if (e.reps === undefined && exerciseSeconds(e) < MIN_EXERCISE_SECONDS) return '2 min at least in all.';
  return null;
}

/** Why a changed list cannot be saved (too many exercises today or on a day to come), or null when it can. */
export const limitError = (changed: SaveState, today: string): string | null =>
  tooManyActive(changed, today) ? `${MAX_ACTIVE_EXERCISES} active exercises at most.` : null;

/** Whether an exercise is on today's island, and on the islands of the next days. */
export interface Plan {
  today: boolean;
  next: boolean;
}

export const planOf = (state: SaveState, id: string, today: string): Plan => ({
  today: exercisesOn(state.schedule, today).includes(id),
  next: exercisesOn(state.schedule, addDays(today, 1)).includes(id),
});

/** The exercise and the versions it replaced, newest first. */
function versions(state: SaveState, id: string): string[] {
  const out: string[] = [];
  for (let e = state.exercises.find((x) => x.id === id); e; e = state.exercises.find((x) => x.id === e?.replaces)) out.push(e.id);
  return out;
}

/** Before the first change of a day, keeps what was planned for it, so what was there all along can tell itself apart. */
function remember(state: SaveState, today: string): SaveState {
  return state.planned?.day === today ? state : { ...state, planned: { day: today, ids: exercisesOn(state.schedule, today) } };
}

const plannedToday = (state: SaveState, today: string) =>
  state.planned?.day === today ? state.planned.ids : exercisesOn(state.schedule, today);

/** An exercise leaves today only if it was put there today (no version of it was planned before) and is not done. */
export function canLeaveToday(state: SaveState, id: string, today: string): boolean {
  const planned = plannedToday(state, today);
  return exercisesOn(state.schedule, today).includes(id) && !state.days[today]?.done.includes(id)
    && !versions(state, id).some((v) => planned.includes(v));
}

/** An exercise joins today unless an older version of it is already done today: editing it cannot count it twice. */
export function canJoinToday(state: SaveState, id: string, today: string): boolean {
  return !versions(state, id).some((v) => v !== id && state.days[today]?.done.includes(v));
}

/** Puts the exercise on today and on the next days, or takes it off, as far as the rules allow. */
export function setPlan(state: SaveState, id: string, plan: Plan, today: string): SaveState {
  const s = remember(state, today);
  const now = planOf(s, id, today);
  let schedule = s.schedule;
  if (plan.today && !now.today && canJoinToday(s, id, today)) schedule = setOn(schedule, today, id, true);
  if (!plan.today && now.today && canLeaveToday(s, id, today)) schedule = setOn(schedule, today, id, false);
  const tomorrow = addDays(today, 1);
  schedule = plan.next ? addFrom(schedule, tomorrow, id) : removeFrom(schedule, tomorrow, id);
  return { ...s, schedule };
}

/**
 * Saves a new exercise, or a new version of `replaces`, then plans it. A new version takes the old one's place, today
 * too unless the old one is already done today (so editing it cannot count it twice).
 */
export function saveExercise(state: SaveState, e: Exercise, replaces: string | null, today: string, plan: Plan): SaveState {
  const s = remember(state, today);
  const clean = { ...e, name: e.name.trim(), instruction: e.instruction.trim(), replaces };
  let schedule = s.schedule;
  if (replaces) {
    schedule = replaceFrom(schedule, addDays(today, 1), replaces, e.id);
    if (!s.days[today]?.done.includes(replaces)) schedule = replaceOn(schedule, today, replaces, e.id);
  }
  const saved = {
    ...s,
    exercises: [...s.exercises, clean],
    list: replaces ? s.list.map((x) => (x === replaces ? e.id : x)) : [...s.list, e.id],
    schedule,
  };
  return setPlan(saved, e.id, plan, today);
}

/** Takes the exercise out of the list and of the days from tomorrow on; out of today too when it may leave today. */
export function removeExercise(state: SaveState, id: string, today: string): SaveState {
  const s = remember(state, today);
  const schedule = removeFrom(s.schedule, addDays(today, 1), id);
  return {
    ...s,
    list: s.list.filter((x) => x !== id),
    schedule: canLeaveToday(s, id, today) ? setOn(schedule, today, id, false) : schedule,
  };
}

export interface ListedExercise {
  exercise: Exercise;
  plan: Plan;
  /** Put on today today and not done yet: it may still leave today. */
  newToday: boolean;
}

/** The Exercises tab: the exercises of the next days, newest first, then the others. */
export function exerciseList(state: SaveState, today: string): ListedExercise[] {
  return state.list
    .map((id) => state.exercises.find((e) => e.id === id))
    .filter((e): e is Exercise => !!e)
    .map((exercise) => ({ exercise, plan: planOf(state, exercise.id, today), newToday: canLeaveToday(state, exercise.id, today) }))
    .sort((x, y) => Number(y.plan.next) - Number(x.plan.next) || y.exercise.addedAt - x.exercise.addedAt);
}
