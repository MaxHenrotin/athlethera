import { addDays } from './clock';
import type { SaveState } from './state';

type Days = SaveState['days'];

/** Finished days in a row, ending on `day` (0 if `day` itself is not finished). */
export function streakOn(days: Days, day: string): number {
  let n = 0;
  while (days[addDays(day, -n)]) n++;
  return n;
}

/** The streak shown today: it counts until the end of today, so it holds while today's session is still to do. */
export function currentStreak(days: Days, today: string): number {
  return days[today] ? streakOn(days, today) : streakOn(days, addDays(today, -1));
}
