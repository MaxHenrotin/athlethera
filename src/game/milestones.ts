import type { SaveState } from './state';
import { streakOn } from './streak';

/** The streak lengths that earn a badge, and the fish each one gives. */
export const MILESTONES = [3, 7, 14, 30, 50, 100];
const BONUS: Record<number, number> = { 3: 10, 7: 20, 14: 30, 30: 50, 50: 75, 100: 100 };
export const milestoneBonus = (days: number) => BONUS[days] ?? 0;

/** The milestone `day`'s streak just reached, if its badge is not earned yet (0 otherwise). */
export function newMilestone(state: SaveState, day: string): number {
  const streak = streakOn(state.days, day, state.frozen);
  return MILESTONES.includes(streak) && !state.milestones.includes(streak) ? streak : 0;
}
