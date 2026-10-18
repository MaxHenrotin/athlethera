/** Voxel size, and how flat the islands look (their height over their width), in px. */
export const VOXEL = 16;
export const SQUASH = 0.87;
/** The path is laid out on this width, centred on wider screens. */
export const PATH_WIDTH = 360;
/** An island's edge swells or sinks around its radius by these factors. */
const MIN_LUMP = 0.9;
export const MAX_LUMP = 1.08;
const LUMPS = 9;
/** The rows of rock under an island, as a share of its width: it tapers underneath, like an upside-down hill. */
const UNDERSIDE = [0.75, 0.45];

/** Room for the exercises of a day: the more there are, the bigger the island. */
export const islandRadius = (count: number) => 72 + 12 * Math.max(count, 1);

/** How a day's island looks: green and growing, dead, bare and pale (today, nothing done yet), or a cloud (to come). */
export type IslandMode = 'alive' | 'dead' | 'neutral' | 'cloud';

/** What stands on an island, by the box it takes above its foot: width, height above, depth below (px). */
export const BOX = {
  cube: [48, 44, 14], tree: [28, 46, 2], bush: [24, 16, 2], flower: [10, 14, 1], deadTree: [26, 34, 2], tuft: [12, 10, 1],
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

export interface Island {
  /** The top-left corners of its voxels, from the island's centre, on a grid of VOXEL. */
  cells: { x: number; y: number; alt: boolean }[];
  /** The rows of rock under it, narrower and narrower, on the same grid (one list of cells per row, top first). */
  underside: Island['cells'][];
  /** Where each exercise's cube stands (its foot), in the order of the exercises. */
  cubes: Spot[];
  /** A tree or a bush for each exercise done, in the order they were done, with the exercise that grew it. */
  plants: (Spot & { kind: 'tree' | 'bush'; id: string })[];
  /** Three flowers for each exercise done, in one of three colours. */
  flowers: (Spot & { color: 1 | 2 | 3; id: string })[];
  /** Dead trees and dry grass on a missed day. */
  decor: (Spot & { kind: 'deadTree' | 'tuft' })[];
}

/**
 * The island of `day`, with a cube per exercise (`count`) and, when alive, a plant and a few flowers per exercise in
 * `done`. Everything is drawn from the day, so an island never changes shape, and what grew keeps its spot as more
 * exercises are done.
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
  /** The voxels inside the island's edge once squeezed to `width` of its width (keeping its height). */
  const footprint = (width: number) => {
    const inside: Island['cells'] = [];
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
  const cells = footprint(1);
  const underside = UNDERSIDE.map(footprint);
  const cubes = cubeSpots(r, count, rand);
  const taken = cubes.map((c) => boxOf('cube', c));
  const plants: Island['plants'] = [];
  const flowers: Island['flowers'] = [];
  const decor: Island['decor'] = [];
  if (mode === 'alive') {
    for (const id of done) {
      const own = random(day + id);
      const kind = own() < 0.5 ? 'tree' : 'bush';
      const spot = place(kind, r, taken, own);
      if (spot) plants.push({ ...spot, kind, id });
      for (let k = 0; k < 3; k++) {
        const color = (1 + Math.floor(own() * 3)) as 1 | 2 | 3;
        const bloom = place('flower', r, taken, own);
        if (bloom) flowers.push({ ...bloom, color, id });
      }
    }
  } else if (mode === 'dead') {
    const kinds: ('deadTree' | 'tuft')[] = [...Array(1 + Math.floor(count / 3)).fill('deadTree'), ...Array(5).fill('tuft')];
    for (const kind of kinds) {
      const spot = place(kind, r, taken, rand);
      if (spot) decor.push({ ...spot, kind });
    }
  }
  return { cells, underside, cubes, plants, flowers, decor };
}

export interface IslandPlace { top: number; cx: number; cy: number; r: number; height: number }

/** Where each island sits on the path, from the number of exercises of each day: stacked down, swaying left and right. */
export function islandLayout(counts: number[]): IslandPlace[] {
  let top = 0;
  return counts.map((count, i) => {
    const r = islandRadius(count);
    const reachY = Math.round(r * SQUASH * MAX_LUMP);
    const sway = Math.max(0, Math.min(36, Math.floor(PATH_WIDTH / 2 - 8 - r * MAX_LUMP)));
    const place = { top, cx: Math.round(PATH_WIDTH / 2 + (i % 2 ? sway : -sway)), cy: 44 + reachY, r, height: 44 + 2 * reachY + 64 };
    top += place.height;
    return place;
  });
}

/** The shapes of the clouds in the sky, as rows of voxels: white on top, shaded underneath. */
const CLOUD_SHAPES = [
  [' ## ', '####', ' == '],
  ['  ##  ', ' #### ', '######', ' ==== '],
];

/** A cloud of the sky: its top centre, and its voxels from there (`alt` for the shaded ones). */
export interface SkyCloud { x: number; y: number; cells: Island['cells'] }

/** A cloud beside each day's island, on the side it sways away from, drawn from the day so it never moves. */
export function skyClouds(days: string[], places: IslandPlace[]): SkyCloud[] {
  return places.map((p, i) => {
    const rand = random(`${days[i]} sky`);
    const shape = CLOUD_SHAPES[Math.floor(rand() * CLOUD_SHAPES.length)];
    const offset = 24 + rand() * 32;
    const cells = shape.flatMap((row, j) => [...row].flatMap((ch, k) =>
      ch === ' ' ? [] : [{ x: (k - row.length / 2) * VOXEL, y: j * VOXEL, alt: ch === '=' }]));
    return { x: Math.round(i % 2 ? offset : PATH_WIDTH - offset), y: Math.round(p.top + p.height * (0.2 + rand() * 0.6)), cells };
  });
}
