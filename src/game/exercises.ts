import type { Exercise, SaveState } from './state';

const inRange = (n: number, min: number, max: number) => Number.isInteger(n) && n >= min && n <= max;

/** Why the exercise cannot be saved, or null when it can. */
export function exerciseError(e: Exercise): string | null {
  if (!e.name.trim()) return 'Give the exercise a name.';
  if (!inRange(e.sets, 1, 20)) return 'Sets: from 1 to 20.';
  if (!inRange(e.amount, 1, 999)) return `${e.kind === 'reps' ? 'Reps' : 'Seconds'}: from 1 to 999.`;
  if (!inRange(e.restSeconds, 0, 600)) return 'Rest: from 0 to 600 seconds.';
  return null;
}

/** Adds the exercise at the end, or replaces the one with the same id. */
export function saveExercise(state: SaveState, e: Exercise): SaveState {
  const clean = { ...e, name: e.name.trim(), instruction: e.instruction.trim() };
  const exists = state.exercises.some((x) => x.id === e.id);
  return {
    ...state,
    exercises: exists ? state.exercises.map((x) => (x.id === e.id ? clean : x)) : [...state.exercises, clean],
  };
}

/** Moves an exercise one place up (-1) or down (+1). */
export function moveExercise(state: SaveState, id: string, delta: -1 | 1): SaveState {
  const from = state.exercises.findIndex((x) => x.id === id);
  const to = from + delta;
  if (from < 0 || to < 0 || to >= state.exercises.length) return state;
  const exercises = [...state.exercises];
  [exercises[from], exercises[to]] = [exercises[to], exercises[from]];
  return { ...state, exercises };
}

/** Deletes an exercise, also from a running session (which keeps its place on the current exercise). */
export function removeExercise(state: SaveState, id: string): SaveState {
  const exercises = state.exercises.filter((x) => x.id !== id);
  const s = state.session;
  const at = s ? s.queue.indexOf(id) : -1;
  if (!s || at < 0) return { ...state, exercises };
  return {
    ...state,
    exercises,
    session: {
      ...s,
      queue: s.queue.filter((x) => x !== id),
      index: at < s.index ? s.index - 1 : s.index,
      setsDone: at === s.index ? 0 : s.setsDone,
      done: s.done.filter((x) => x !== id),
      skipped: s.skipped.filter((x) => x !== id),
    },
  };
}
