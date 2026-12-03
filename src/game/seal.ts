/** What the seal can do on its own between naps, in the order the day's exercises unlock them. */
export type SealMove = 'ball' | 'dive' | 'swim';
const MOVES: SealMove[] = ['ball', 'dive', 'swim'];

/** Whether the seal is awake on today's floe, and the moves it picks from at random while awake. */
export type SealMood = { awake: boolean; moves: SealMove[] };

/**
 * The seal on a day with `done` of its `total` exercises done: asleep until the first one, which wakes it up, then the
 * ball at the 2nd, the dive at the 3rd and the swim at the 4th. On a shorter day, the last exercise gives what is left.
 */
export function sealMood(done: number, total: number): SealMood {
  if (done === 0) return { awake: false, moves: [] };
  return { awake: true, moves: done >= total ? MOVES : MOVES.slice(0, done - 1) };
}

/** What going from one mood to the next unlocked: the seal waking up, then each new move. */
export const sealUnlocks = (from: SealMood, to: SealMood): ('awake' | SealMove)[] => [
  ...(to.awake && !from.awake ? ['awake' as const] : []),
  ...to.moves.filter((m) => !from.moves.includes(m)),
];
