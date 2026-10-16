import type { Exercise } from '../game/state';

export const formatSeconds = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** "3 sets of 10 reps, 30 s rest" */
export function exerciseSummary(e: Exercise): string {
  const set = `${plural(e.sets, 'set')} of ${e.kind === 'reps' ? plural(e.amount, 'rep') : `${e.amount} s`}`;
  if (e.sets === 1) return set;
  return `${set}, ${e.restSeconds ? `${e.restSeconds} s rest` : 'no rest'}`;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** "Fri 16" for "2026-10-16". */
export function dayLabel(key: string): string {
  const [y, m, d] = key.split('-').map(Number);
  return `${WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]} ${d}`;
}
