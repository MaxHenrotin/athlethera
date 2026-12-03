/** How flat every floe looks (its height over its width). */
export const SQUASH = 0.87;
/** The path is laid out on this width, centred on wider screens. */
export const PATH_WIDTH = 360;
/** An island's edge swells or sinks around its radius by these factors. */
const MIN_LUMP = 0.9;
export const MAX_LUMP = 1.08;
const LUMPS = 9;
/** How many points trace a floe's edge, smoothed into round curves. */
const EDGE_POINTS = 36;
/** Room above a day that starts a new stage, for the stage's sign. */
export const STAGE_GAP = 64;

/** Room for the exercises of a day: the more there are, the bigger the island. */
export const islandRadius = (count: number) => 72 + 12 * Math.max(count, 1);

/**
 * How a day's island looks: growing (an exercise done), quiet (a missed day: calm and bare, never dead), frozen (a missed day an ice block covered), bare and pale (today, nothing done yet), or a cloud (to come).
 */
export type IslandMode = 'alive' | 'quiet' | 'frozen' | 'neutral' | 'cloud';

/** What stands on an island, by the box it takes above its foot: width, height above, depth below (px). */
export const BOX = {
  cube: [48, 44, 14], seal: [60, 56, 4], spire: [20, 32, 2], snowman: [26, 44, 2],
} as const;
type Kind = keyof typeof BOX;
type Spot = { x: number; y: number };
type Box = [number, number, number, number];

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

const boxOf = (kind: Kind, { x, y }: Spot): Box => {
  const [w, h, below] = BOX[kind];
  return [x - w / 2, y - h, x + w / 2, y + below];
};
const apart = (a: Box, b: Box) => a[2] <= b[0] || a[0] >= b[2] || a[3] <= b[1] || a[1] >= b[3];

/** A free spot for something's foot on the island, clear of the boxes to avoid; null when there is no room left. */
function place(kind: Kind, r: number, avoid: Box[], rand: () => number, tries = 400): Spot | null {
  const reach = r * 0.88 - BOX[kind][0] / 2;
  for (let t = 0; t < tries; t++) {
    const a = rand() * Math.PI * 2;
    const dist = Math.sqrt(rand()) * reach;
    const spot = { x: Math.round(Math.cos(a) * dist), y: Math.round(Math.sin(a) * dist * SQUASH) };
    const box = boxOf(kind, spot);
    if (box[1] >= -r * SQUASH && avoid.every((b) => apart(box, b))) return spot;
  }
  return null;
}

/**
 * Where the cubes stand: dropped one by one at random spots where they fit, as many tries as it takes. When a try
 * paints itself into a corner, the next one starts over. If none works, the cubes go on staggered rows (56 px apart,
 * rows 60 px apart) shifted a little each day, where seven always fit.
 */
function cubeSpots(r: number, count: number, rand: () => number): Spot[] {
  for (let attempt = 0; attempt < 40; attempt++) {
    const spots: Spot[] = [];
    const taken: Box[] = [];
    for (let k = 0; k < count; k++) {
      const spot = place('cube', r, taken, rand, 60);
      if (!spot) break;
      spots.push(spot);
      taken.push(boxOf('cube', spot));
    }
    if (spots.length === count) return spots;
  }
  const [w] = BOX.cube;
  const reach = r * 0.88 - w / 2;
  const shiftX = Math.round(rand() * 28);
  const shiftY = Math.round(rand() * 20 - 10);
  const rows: Spot[] = [];
  for (let row = -4; row <= 4; row++) {
    for (let col = -4; col <= 4; col++) {
      const spot = { x: col * 56 + (row % 2 ? 28 : 0) + shiftX - 14, y: row * 60 + shiftY };
      if (Math.hypot(spot.x, spot.y / SQUASH) <= reach && boxOf('cube', spot)[1] >= -r * SQUASH) rows.push(spot);
    }
  }
  for (let i = rows.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [rows[i], rows[j]] = [rows[j], rows[i]];
  }
  return rows.slice(0, count);
}

/**
 * Where the seal sits: on a free spot of the floe, or else on its rim, half over the water, from the front round to the
 * back, wherever the cubes leave room.
 */
function sealSpot(r: number, edge: (angle: number) => number, taken: Box[], rand: () => number): Spot | null {
  const inside = place('seal', r, taken, rand, 200);
  if (inside) return inside;
  for (let k = 0; k < 24; k++) {
    const a = Math.PI / 2 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (Math.PI / 12);
    const d = edge(a) * 0.9;
    const spot = { x: Math.round(Math.cos(a) * d), y: Math.round(Math.sin(a) * d * SQUASH) };
    if (taken.every((b) => apart(boxOf('seal', spot), b))) return spot;
  }
  return null;
}

/** A round drift of snow on a floe: its centre, from the floe's centre (already squashed), and its radius. */
export type Drift = { x: number; y: number; r: number };

/**
 * The snow on a floe of radius `r` and edge `edge`, for the `share` of the day's exercises done: round drifts on a
 * staggered grid over the floe, taken from the one nearest a spot drawn from the day outward, so the snow spreads from
 * there and what lay before stays. Once every exercise is done, all of them: the floe is white to its edge.
 */
function snowDrifts(day: string, r: number, edge: (angle: number) => number, share: number): Drift[] {
  if (share <= 0) return [];
  const rand = random(`${day} snow`);
  const step = r * 0.36;
  const round = (v: number) => Math.round(v * 10) / 10;
  const cells: Drift[] = [];
  for (let j = -4; j <= 4; j++) {
    for (let i = -4; i <= 4; i++) {
      const x = (i + (j % 2 ? 0.5 : 0)) * step + (rand() - 0.5) * step * 0.4;
      const y = j * step * 0.87 + (rand() - 0.5) * step * 0.4;
      const size = step * (0.74 + rand() * 0.16);
      if (Math.hypot(x, y) < edge(Math.atan2(y, x)) * 0.86) cells.push({ x: round(x), y: round(y * SQUASH), r: round(size) });
    }
  }
  const a = rand() * Math.PI * 2;
  const origin = { x: Math.cos(a) * r * 0.3, y: Math.sin(a) * r * 0.3 };
  const far = (d: Drift) => Math.hypot(d.x - origin.x, d.y / SQUASH - origin.y);
  cells.sort((p, q) => far(p) - far(q));
  return cells.slice(0, Math.max(1, Math.round(cells.length * share)));
}

export type Island = {
  /** Where each exercise's cube stands (its foot), in the order of the exercises. */
  cubes: Spot[];
  /** Where the seal sits when it is on this island (today's), clear of the cubes; null when there is no room. */
  seal: Spot | null;
  /** An ice spire for each exercise done, in the order they were done, with the exercise behind it. */
  spires: (Spot & { id: string })[];
  /** How much of the floe snow covers, from 0 to 1: the share of the day's exercises done. */
  snow: number;
  /** The drifts that make that snow, the first ones laid first. */
  drifts: Drift[];
  /** Where the snowman stands once every exercise of the day is done; null before that, or with no room. */
  snowman: Spot | null;
  /** Points around the floe's round, lumpy edge, from its centre, already squashed. */
  outline: Spot[];
};

/**
 * The floe of `day`, with a cube per exercise (`count`) and, when alive, snow over the share of them `done`, an ice
 * spire per exercise done, and a snowman once all of them are. Everything is drawn from the day, so a floe never
 * changes shape, and what piled up keeps its spot as more exercises are done.
 */
export function island(day: string, count: number, mode: IslandMode, done: string[]): Island {
  const r = islandRadius(count);
  const rand = random(day);
  const lumps = Array.from({ length: LUMPS }, () => MIN_LUMP + rand() * (MAX_LUMP - MIN_LUMP));
  const edge = (angle: number) => {
    const f = ((angle + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2) * LUMPS;
    const i = Math.floor(f);
    return r * (lumps[i % LUMPS] * (1 - (f - i)) + lumps[(i + 1) % LUMPS] * (f - i));
  };
  const cubes = cubeSpots(r, count, rand);
  const taken = cubes.map((c) => boxOf('cube', c));
  const seal = sealSpot(r, edge, taken, rand);
  if (seal) taken.push(boxOf('seal', seal));
  const spires: Island['spires'] = [];
  if (mode === 'alive') {
    for (const id of done) {
      const spot = place('spire', r, taken, random(day + id));
      if (spot) spires.push({ ...spot, id });
    }
  }
  const outline = Array.from({ length: EDGE_POINTS }, (_, k) => {
    const a = (k / EDGE_POINTS) * Math.PI * 2;
    const d = edge(a);
    return { x: Math.round(Math.cos(a) * d * 10) / 10, y: Math.round(Math.sin(a) * d * SQUASH * 10) / 10 };
  });
  const alive = mode === 'alive';
  const snow = alive ? Math.min(1, done.length / Math.max(count, 1)) : 0;
  let snowman: Spot | null = null;
  if (alive && snow === 1) {
    const own = random(`${day} snowman`);
    snowman = place('snowman', r, [...taken, ...spires.map((g) => boxOf('spire', g))], own) ?? place('snowman', r, taken, own);
  }
  return { cubes, seal, spires, snow, drifts: snowDrifts(day, r, edge, snow), snowman, outline };
}

/** A closed SVG path through the points, rounded: each stretch is a curve that keeps the line smooth through them. */
export function roundPath(points: Spot[]): string {
  const n = points.length;
  const at = (i: number) => points[(i + n) % n];
  const f = (v: number) => Math.round(v * 10) / 10;
  let d = `M${f(at(0).x)} ${f(at(0).y)}`;
  for (let i = 0; i < n; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${f(p1.x + (p2.x - p0.x) / 6)} ${f(p1.y + (p2.y - p0.y) / 6)} ${f(p2.x - (p3.x - p1.x) / 6)} ${f(p2.y - (p3.y - p1.y) / 6)} ${f(p2.x)} ${f(p2.y)}`;
  }
  return `${d}Z`;
}

/**
 * Where an island sits on the path. `stageTop` is set on a day that starts a stage, for the stage's sign above it.
 */
export interface IslandPlace { top: number; cx: number; cy: number; r: number; height: number; stageTop: number | null }

/**
 * Where each island sits on the path, from the number of exercises of each day: stacked down, swaying left and right,
 * with room for a sign above the days in `stageStarts`.
 */
export function islandLayout(counts: number[], stageStarts: boolean[] = []): IslandPlace[] {
  let top = 0;
  return counts.map((count, i) => {
    const stageTop = stageStarts[i] ? top : null;
    if (stageStarts[i]) top += STAGE_GAP;
    const r = islandRadius(count);
    const reachY = Math.round(r * SQUASH * MAX_LUMP);
    const sway = Math.max(0, Math.min(36, Math.floor(PATH_WIDTH / 2 - 8 - r * MAX_LUMP)));
    const place = { top, cx: Math.round(PATH_WIDTH / 2 + (i % 2 ? sway : -sway)), cy: 44 + reachY, r, height: 44 + 2 * reachY + 64, stageTop };
    top += place.height;
    return place;
  });
}

/** A small wave on the water: its centre, its size, and how far into its loop it starts (in seconds). */
export type SeaWave = { x: number; y: number; size: number; delay: number };
/** How long a wave takes to swell, drift and fade away, before it starts again. */
export const WAVE_LOOP = 6;

/**
 * Five small waves around each day's floe, drawn from the day so they always come back in the same spots: three on
 * the open water beside it (the side it sways away from), when there is room, and two in the gap below it, on the side
 * the next floe leaves free.
 */
export function seaWaves(days: string[], places: IslandPlace[]): SeaWave[] {
  return places.flatMap((p, i) => {
    const rand = random(`${days[i]} sea`);
    const side = p.cx <= PATH_WIDTH / 2 ? 1 : -1;
    const wave = (x: number, y: number) => {
      const size = Math.round((0.7 + rand() * 0.4) * 100) / 100;
      return { x: Math.round(x), y: Math.round(y), size, delay: Math.round(rand() * WAVE_LOOP * 10) / 10 };
    };
    const edge = p.cx + side * (p.r * MAX_LUMP + 26);
    const room = (side > 0 ? PATH_WIDTH - edge : edge) - 26;
    const beside = room > 0 ? [0.2, 0.5, 0.8].map((f) => wave(edge + side * rand() * room, p.top + p.height * (f + (rand() - 0.5) * 0.1))) : [];
    // The gap below runs from just past the floe's middle to the path's edge, away from the next floe.
    const from = p.cx + side * 20;
    const to = side > 0 ? 26 : PATH_WIDTH - 26;
    const below = [0, 0.5].map((f) => wave(from + (to - from) * (f + rand() * 0.5), p.top + p.height - 30 + f * 20 + (rand() - 0.5) * 6));
    return [...beside, ...below];
  });
}
