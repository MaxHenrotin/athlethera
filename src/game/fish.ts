import { todayProgress } from './progress';
import type { SaveState } from './state';

/**
 * Fish are Floe's currency (the streak is the ball, apart from them). They reward showing up, not doing more: an
 * exercise pays the same every day, only the first few of a day pay, and finishing the day's plan opens one chest.
 */
export const FISH_PER_EXERCISE = 10;
/** Only this many exercises a day pay fish. */
export const PAID_EXERCISES_PER_DAY = 3;

/** What the `n`th exercise validated in a day (from 1) pays. */
export const exerciseFish = (n: number) => (n <= PAID_EXERCISES_PER_DAY ? FISH_PER_EXERCISE : 0);

/** The fish a day's exercises paid, without its chest: what an older save is credited with. */
export const dayFish = (done: number) => Math.min(done, PAID_EXERCISES_PER_DAY) * FISH_PER_EXERCISE;

/** The chest of a day's goal: 15, 20, 25 or 30 fish, drawn from the day so it is the same every time. */
export function goalBonus(day: string): number {
  const hash = [...day].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261) >>> 0;
  return 15 + 5 * (hash % 4);
}

/** Whether `day`'s goal is reached: it has exercises, and every one of them is done. */
export function goalReached(state: SaveState, day: string): boolean {
  const { done, total } = todayProgress(state, day);
  return total > 0 && done >= total;
}
