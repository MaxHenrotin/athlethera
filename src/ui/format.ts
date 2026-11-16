import type { Exercise } from '../game/state';

export const formatSeconds = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** What one set asks: "45 s", or "12 reps" for an exercise counted in reps. */
export const setDose = (e: Exercise) => (e.reps === undefined ? `${e.seconds} s` : `${e.reps} reps`);

/** "3 sets of 45 s, 30 s rest" */
export function exerciseSummary(e: Exercise): string {
  const set = `${plural(e.sets, 'set')} of ${setDose(e)}`;
  if (e.sets === 1) return set;
  return `${set}, ${e.restSeconds ? `${e.restSeconds} s rest` : 'no rest'}`;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** "Fri 16" for "2026-10-16". */
export function dayLabel(key: string): string {
  const [y, m, d] = key.split('-').map(Number);
  return `${WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]} ${d}`;
}
