import { addDays } from './clock';
import type { SaveState } from './state';

type Days = SaveState['days'];

/** Days in a row with an exercise validated, ending on `day` (0 if `day` itself has none). */
export function streakOn(days: Days, day: string): number {
  let n = 0;
  while (days[addDays(day, -n)]) n++;
  return n;
}

/** The streak shown today: it counts until the end of today, so it holds while today has nothing validated yet. */
export function currentStreak(days: Days, today: string): number {
  return days[today] ? streakOn(days, today) : streakOn(days, addDays(today, -1));
}

/** The streak today reaches once an exercise is validated (already reached if one is). */
export function todayStreak(days: Days, today: string): number {
  return streakOn(days, addDays(today, -1)) + 1;
}
