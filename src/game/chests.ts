import { exercisesOn } from './schedule';
import type { SaveState } from './state';

/** Chests are collected on Athlepolis, which accepts at most this many from us per day. */
export const MAX_CHESTS_PER_DAY = 3;

/** Chests a day earns: one per exercise validated, at most 3. Every day is the same, whatever the streak. */
export const dayChests = (validated: number) => Math.min(validated, MAX_CHESTS_PER_DAY);

/** Today's chests so far, and the most today can give once every exercise of today is validated. */
export function todayChests(state: SaveState, today: string): { earned: number; max: number } {
  const record = state.days[today];
  const all = new Set([...exercisesOn(state.schedule, today), ...(record?.done ?? [])]);
  return { earned: record?.chests ?? 0, max: dayChests(all.size) };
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
