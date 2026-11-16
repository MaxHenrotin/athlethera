/** The path's two worlds, a week each: round floes of ice, then floating voxel islands. */
export type Season = 'floes' | 'islands';

const DAY_MS = 86_400_000;
/** A Monday: the seasons count whole weeks from it. */
const FIRST_MONDAY = Date.UTC(1970, 0, 5);

/** The season of `day`: it turns every Monday, the same for every player. */
export function season(day: string): Season {
  const [y, m, d] = day.split('-').map(Number);
  const week = Math.floor((Date.UTC(y, m - 1, d) - FIRST_MONDAY) / DAY_MS / 7);
  return week % 2 === 0 ? 'floes' : 'islands';
}
