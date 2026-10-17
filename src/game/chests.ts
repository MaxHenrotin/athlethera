import { exercisesOn } from './schedule';
import type { SaveState } from './state';
import { todayStreak } from './streak';

/** Chests are collected on Athlepolis, which accepts at most this many from us per day. */
export const MAX_CHESTS_PER_DAY = 3;

/**
 * Chests the first exercise of a day earns, given the streak that day reaches:
 * 3 on every 30th day, 2 on every 7th day, otherwise 1.
 */
export function chestsForStreak(streak: number): number {
  if (streak % 30 === 0) return 3;
  if (streak % 7 === 0) return 2;
  return 1;
}

/** Chests a day earns: one per exercise validated, plus the streak bonus with the first one, at most 3. */
export function dayChests(validated: number, streak: number): number {
  return validated ? Math.min(validated + chestsForStreak(streak) - 1, MAX_CHESTS_PER_DAY) : 0;
}

/** Today's chests so far, and the most today can give once every exercise of today is validated. */
export function todayChests(state: SaveState, today: string): { earned: number; max: number } {
  const record = state.days[today];
  const all = new Set([...exercisesOn(state.schedule, today), ...(record?.done ?? [])]);
  return { earned: record?.chests ?? 0, max: dayChests(all.size, todayStreak(state.days, today)) };
}

/**
 * The link that hands today's chests to Athlepolis. `today` is the total given today (0 to 3), not the new ones:
 * Athlepolis only opens the ones it has not received yet, so the link can be opened again safely.
 * With no chest yet, it just opens Athlepolis.
 */
export function collectUrl(base: string, today: number): string {
  const root = `${base.replace(/\/$/, '')}/`;
  return today > 0 ? `${root}?reward=athlethera&today=${today}` : root;
}
