import { exercisesOn } from './schedule';
import type { SaveState } from './state';

/** Today so far: the exercises done, out of every exercise of today (and any done today without being one of them). */
export function todayProgress(state: SaveState, today: string): { done: number; total: number } {
  const done = state.days[today]?.done ?? [];
  return { done: done.length, total: new Set([...exercisesOn(state.schedule, today), ...done]).size };
}
