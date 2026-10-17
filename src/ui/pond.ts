/** Pond and lily sizes, in px. */
export const POND = 184;
export const LILY = 44;

/** Seven spots that never overlap: the middle and a ring of six. Each lily drifts a little around its spot. */
const RING = 56;
const DRIFT = 4;

/** A small deterministic random generator (mulberry32) seeded from a string. */
function random(seed: string): () => number {
  let a = [...seed].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Where the `count` lilies (7 at most) of a day float in its pond, from the pond's centre, with the turn of each pad.
 * They look scattered but always land on the same spots for the same day.
 */
export function lilies(day: string, count: number): { x: number; y: number; turn: number }[] {
  const rand = random(day);
  const tilt = rand() * Math.PI * 2;
  const spots = [{ x: 0, y: 0 }, ...Array.from({ length: 6 }, (_, i) => {
    const angle = tilt + (i * Math.PI) / 3;
    return { x: Math.cos(angle) * RING, y: Math.sin(angle) * RING };
  })];
  for (let i = spots.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [spots[i], spots[j]] = [spots[j], spots[i]];
  }
  return spots.slice(0, count).map(({ x, y }) => ({
    x: Math.round(x + (rand() * 2 - 1) * DRIFT),
    y: Math.round(y + (rand() * 2 - 1) * DRIFT),
    turn: Math.round(rand() * 360),
  }));
}
