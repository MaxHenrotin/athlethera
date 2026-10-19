import { addDays } from './clock';
import type { SaveState } from './state';

type Days = SaveState['days'];

/**
 * Days in a row with an exercise validated, ending on `day` (0 if `day` has none and no ice block covered it). A day an
 * ice block covered (`frozen`) keeps the streak going but does not count in it.
 */
export function streakOn(days: Days, day: string, frozen: string[] = []): number {
  let n = 0;
  for (let d = day; days[d] || frozen.includes(d); d = addDays(d, -1)) if (days[d]) n++;
  return n;
}

/** The streak shown today: it counts until the end of today, so it holds while today has nothing validated yet. */
export function currentStreak(days: Days, today: string, frozen: string[] = []): number {
  return streakOn(days, days[today] ? today : addDays(today, -1), frozen);
}
