import { season, type Season } from '../game/season';

/** Voxel size of the floating islands, in px, and how flat every island looks (its height over its width). */
export const VOXEL = 16;
export const SQUASH = 0.87;
/** The path is laid out on this width, centred on wider screens. */
export const PATH_WIDTH = 360;
/** An island's edge swells or sinks around its radius by these factors. */
const MIN_LUMP = 0.9;
export const MAX_LUMP = 1.08;
const LUMPS = 9;
/** How many points trace a floe's edge, smoothed into round curves. */
const EDGE_POINTS = 36;
/** The rows of rock under a floating island, as a share of its width: it tapers underneath, like an upside-down hill. */
const UNDERSIDE = [0.75, 0.45];
/** Room above a day that starts a new stage, for the stage's sign. */
export const STAGE_GAP = 64;

/** Room for the exercises of a day: the more there are, the bigger the island. */
export const islandRadius = (count: number) => 72 + 12 * Math.max(count, 1);

/**
 * How a day's island looks: growing (an exercise done), quiet (a missed day: a calm, bare floe, or a dead floating
 * island), frozen (a missed day an ice block covered), bare and pale (today, nothing done yet), or a cloud (to come).
 */
export type IslandMode = 'alive' | 'quiet' | 'frozen' | 'neutral' | 'cloud';

/** What stands on an island, by the box it takes above its foot: width, height above, depth below (px). */
export const BOX = {
  cube: [48, 44, 14], seal: [60, 56, 4], spire: [28, 46, 2], mound: [28, 22, 2], sparkle: [10, 14, 1],
  tree: [28, 46, 2], bush: [24, 16, 2], flower: [10, 14, 1], deadTree: [26, 34, 2], tuft: [12, 10, 1],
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

/** The top-left corner of a voxel, from the island's centre, on a grid of VOXEL. */
export type Cell = { x: number; y: number; alt: boolean };

/** What grows for each exercise done: snow on the floes, plants on the floating islands. */
const GROWTHS = { floes: ['spire', 'mound'], islands: ['tree', 'bush'] } as const;
const SPARKLE = { floes: 'sparkle', islands: 'flower' } as const;

export type Island = {
  /** Where each exercise's cube stands (its foot), in the order of the exercises. */
  cubes: Spot[];
  /** Where the seal sits when it is on this island (today's), clear of the cubes; null when there is no room. */
  seal: Spot | null;
  /**
   * For each exercise done, in the order they were done, with the exercise behind it: an ice spire or a snow mound on
   * a floe, a tree or a bush on a floating island.
   */
  growths: (Spot & { kind: (typeof GROWTHS)[Season][number]; id: string })[];
  /** Three sparkles (flowers on a floating island) for each exercise done, in one of three colours. */
  sparkles: (Spot & { color: 1 | 2 | 3; id: string })[];
  /** Dead trees and dry grass on a missed day's floating island. */
  decor: (Spot & { kind: 'deadTree' | 'tuft' })[];
} & (
  /** A floe: points around its round, lumpy edge, from its centre, already squashed. */
  | { season: 'floes'; outline: Spot[] }
  /** A floating island: its voxels, and the rows of rock under it, narrower and narrower (top first). */
  | { season: 'islands'; cells: Cell[]; underside: Cell[][] }
);

/**
 * The island of `day`, in the day's season, with a cube per exercise (`count`) and, when alive, a snow pile or a plant
 * and a few sparkles or flowers per exercise in `done`. Everything is drawn from the day, so an island never changes
 * shape, and what grew keeps its spot as more exercises are done.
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
  const look = season(day);
  const cubes = cubeSpots(r, count, rand);
  const taken = cubes.map((c) => boxOf('cube', c));
  const seal = sealSpot(r, edge, taken, rand);
  if (seal) taken.push(boxOf('seal', seal));
  const growths: Island['growths'] = [];
  const sparkles: Island['sparkles'] = [];
  const decor: Island['decor'] = [];
  if (mode === 'alive') {
    for (const id of done) {
      const own = random(day + id);
      const kind = GROWTHS[look][own() < 0.5 ? 0 : 1];
      const spot = place(kind, r, taken, own);
      if (spot) growths.push({ ...spot, kind, id });
      for (let k = 0; k < 3; k++) {
        const color = (1 + Math.floor(own() * 3)) as 1 | 2 | 3;
        const glint = place(SPARKLE[look], r, taken, own);
        if (glint) sparkles.push({ ...glint, color, id });
      }
    }
  } else if (mode === 'quiet' && look === 'islands') {
    const kinds: ('deadTree' | 'tuft')[] = [...Array(1 + Math.floor(count / 3)).fill('deadTree'), ...Array(5).fill('tuft')];
    for (const kind of kinds) {
      const spot = place(kind, r, taken, rand);
      if (spot) decor.push({ ...spot, kind });
    }
  }
  const things = { cubes, seal, growths, sparkles, decor };
  if (look === 'floes') {
    const outline = Array.from({ length: EDGE_POINTS }, (_, k) => {
      const a = (k / EDGE_POINTS) * Math.PI * 2;
      const d = edge(a);
      return { x: Math.round(Math.cos(a) * d * 10) / 10, y: Math.round(Math.sin(a) * d * SQUASH * 10) / 10 };
    });
    return { ...things, season: look, outline };
  }
  /** The voxels inside the island's edge once squeezed to `width` of its width (keeping its height). */
  const footprint = (width: number) => {
    const inside: Cell[] = [];
    const span = Math.ceil((r * MAX_LUMP) / VOXEL);
    for (let j = -span; j < span; j++) {
      for (let i = -span; i < span; i++) {
        const dx = ((i + 0.5) * VOXEL) / width;
        const dy = ((j + 0.5) * VOXEL) / SQUASH;
        if (Math.hypot(dx, dy) < edge(Math.atan2(dy, dx))) inside.push({ x: i * VOXEL, y: j * VOXEL, alt: (i + j) % 2 !== 0 });
      }
    }
    return inside;
  };
  return { ...things, season: look, cells: footprint(1), underside: UNDERSIDE.map(footprint) };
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

/** The shapes of the voxel clouds of the floating islands' sky, as rows of voxels: white on top, shaded underneath. */
const CLOUD_SHAPES = [
  [' ## ', '####', ' == '],
  ['  ##  ', ' #### ', '######', ' ==== '],
];

/**
 * A cloud of the sky, in the season of its day: round, with its centre and its size (1 or 1.3), or made of voxels,
 * with its top centre and its voxels from there (`alt` for the shaded ones).
 */
export type SkyCloud = { x: number; y: number } & ({ season: 'floes'; size: number } | { season: 'islands'; cells: Cell[] });

/** A cloud beside each day's island, on the side it sways away from, drawn from the day so it never moves. */
export function skyClouds(days: string[], places: IslandPlace[]): SkyCloud[] {
  return places.map((p, i) => {
    const rand = random(`${days[i]} sky`);
    const big = rand() < 0.5 ? 0 : 1;
    const offset = 28 + rand() * 28;
    const at = { x: Math.round(i % 2 ? offset : PATH_WIDTH - offset), y: Math.round(p.top + p.height * (0.2 + rand() * 0.6)) };
    if (season(days[i]) === 'floes') return { ...at, season: 'floes', size: big ? 1.3 : 1 };
    const cells = CLOUD_SHAPES[big].flatMap((row, j) => [...row].flatMap((ch, k) =>
      ch === ' ' ? [] : [{ x: (k - row.length / 2) * VOXEL, y: j * VOXEL, alt: ch === '=' }]));
    return { ...at, season: 'islands', cells };
  });
}
