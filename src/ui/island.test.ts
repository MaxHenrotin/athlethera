import { describe, expect, it } from 'vitest';
import { BOX, island, islandLayout, islandRadius, MAX_LUMP, PATH_WIDTH, roundPath, skyClouds, SQUASH, STAGE_GAP, VOXEL, type Island, type World } from './island';

/** Days drawn as floes in these tests, then days drawn as floating islands. */
const FLOE_DAYS = ['2026-10-16', '2026-10-27', '2026-11-11', '2026-11-29', '2026-12-07'];
const ISLAND_DAYS = ['2026-11-02', '2027-01-01', '2026-12-31', '2026-03-29', '2026-11-17'];
const DAYS = [...FLOE_DAYS, ...ISLAND_DAYS];
const world = (day: string): World => (FLOE_DAYS.includes(day) ? 'floes' : 'islands');
/** A floating island's voxels and the rock under it. */
const voxels = (i: Island) => {
  if (i.world !== 'islands') throw new Error('not a floating island');
  return i;
};
const ids = (n: number) => Array.from({ length: n }, (_, i) => `e${i}`);
type Spot = { x: number; y: number };
const box = (kind: keyof typeof BOX, p: Spot) => {
  const [w, h, below] = BOX[kind];
  return [p.x - w / 2, p.y - h, p.x + w / 2, p.y + below];
};
const apart = (a: number[], b: number[]) => a[2] <= b[0] || a[0] >= b[2] || a[3] <= b[1] || a[1] >= b[3];
const inside = (p: Spot, r: number) => Math.hypot(p.x, p.y / SQUASH) <= r * 0.9;

describe('islandRadius', () => {
  it('grows with the exercises of the day', () => {
    expect(islandRadius(1)).toBeLessThan(islandRadius(4));
    expect(islandRadius(0)).toBe(islandRadius(1));
  });
});

describe('island', () => {
  it('is the same island for the same day', () => {
    expect(island('2026-10-16', 'floes', 4, 'alive', ['e1'])).toEqual(island('2026-10-16', 'floes', 4, 'alive', ['e1']));
    expect(island('2026-10-16', 'floes', 4, 'alive', [])).not.toEqual(island('2026-10-17', 'islands', 4, 'alive', []));
  });
  it('is a round floe or a floating island, as the theme asks, whatever the day', () => {
    for (const day of DAYS) {
      expect(island(day, 'floes', 3, 'alive', []).world).toBe('floes');
      expect(island(day, 'islands', 3, 'alive', []).world).toBe('islands');
    }
  });
  it('has a round, lumpy edge around its centre on a floe, never past its widest reach', () => {
    for (const day of FLOE_DAYS) {
      const r = islandRadius(3);
      const isle = island(day, world(day), 3, 'neutral', []);
      if (isle.world !== 'floes') throw new Error('not a floe');
      expect(isle.outline.length).toBeGreaterThan(20);
      for (const p of isle.outline) {
        const d = Math.hypot(p.x, p.y / SQUASH);
        expect(d).toBeGreaterThan(r * 0.85);
        expect(d).toBeLessThan(r * MAX_LUMP + 1);
      }
    }
  });
  it('tapers underneath a floating island: each row of rock below it is narrower than the one above', () => {
    const width = (cells: Spot[]) => Math.max(...cells.map((c) => c.x)) - Math.min(...cells.map((c) => c.x));
    for (const day of ISLAND_DAYS) {
      const { cells, underside } = voxels(island(day, world(day), 3, 'alive', []));
      expect(underside).toHaveLength(2);
      expect(width(underside[0])).toBeLessThan(width(cells));
      expect(width(underside[1])).toBeLessThan(width(underside[0]));
    }
  });
  it('makes a floating island of whole voxels around its centre', () => {
    const { cells } = voxels(island('2026-11-17', 'islands', 3, 'neutral', []));
    expect(cells.length).toBeGreaterThan(20);
    for (const c of cells) expect([c.x / VOXEL, c.y / VOXEL].every(Number.isInteger)).toBe(true);
  });
  it('leaves room for the seal, on the floe or on its rim, clear of the cubes and the snow', () => {
    for (const day of DAYS) {
      for (let n = 1; n <= 7; n++) {
        const { seal, cubes, growths } = island(day, world(day), n, 'alive', ids(n));
        expect(seal).not.toBeNull();
        for (const c of cubes) expect(apart(box('seal', seal!), box('cube', c))).toBe(true);
        for (const g of growths) expect(apart(box('seal', seal!), box(g.kind, g))).toBe(true);
      }
    }
  });
  it('keeps up to 7 exercise cubes inside and apart, and piles up snow for each exercise done without hiding them', () => {
    for (const day of DAYS) {
      for (let n = 1; n <= 7; n++) {
        const r = islandRadius(n);
        const { cubes, growths } = island(day, world(day), n, 'alive', ids(n));
        expect(cubes).toHaveLength(n);
        expect(growths).toHaveLength(n);
        for (const p of [...cubes, ...growths]) expect(inside(p, r)).toBe(true);
        const cubeBoxes = cubes.map((c) => box('cube', c));
        cubeBoxes.forEach((a, i) => cubeBoxes.forEach((b, j) => i !== j && expect(apart(a, b)).toBe(true)));
        for (const p of growths) for (const c of cubeBoxes) expect(apart(box(p.kind, p), c)).toBe(true);
      }
    }
  });
  it('scatters a few cubes instead of lining them up', () => {
    const days = Array.from({ length: 20 }, (_, i) => `2026-11-${String(i + 1).padStart(2, '0')}`);
    const spread = days.filter((day) => {
      const ys = island(day, world(day), 3, 'neutral', []).cubes.map((c) => c.y);
      return Math.max(...ys) - Math.min(...ys) > 24;
    });
    expect(spread.length).toBeGreaterThanOrEqual(15);
  });
  it('keeps each pile and sparkle where it stands when more exercises are done', () => {
    const one = island('2026-10-16', 'floes', 4, 'alive', ['e2']);
    const three = island('2026-10-16', 'floes', 4, 'alive', ['e2', 'e0', 'e3']);
    expect(three.growths[0]).toEqual(one.growths[0]);
    expect(three.sparkles.slice(0, 3)).toEqual(one.sparkles);
  });
  it('scatters a few sparkles with each exercise done, around the cubes', () => {
    for (const day of DAYS) {
      const { cubes, sparkles } = island(day, world(day), 5, 'alive', ['e0', 'e3']);
      expect(sparkles.map((f) => f.id)).toEqual(['e0', 'e0', 'e0', 'e3', 'e3', 'e3']);
      for (const f of sparkles) {
        expect(inside(f, islandRadius(5))).toBe(true);
        for (const c of cubes) expect(apart(box('sparkle', f), box('cube', c))).toBe(true);
      }
    }
    expect(island('2026-10-16', 'floes', 3, 'quiet', []).sparkles).toEqual([]);
  });
  it('piles up an ice spire or a snow mound for each exercise done, the same one every time', () => {
    const { growths } = island('2026-10-16', 'floes', 7, 'alive', ids(7));
    expect(growths.map((p) => p.id)).toEqual(ids(7));
    const kinds = growths.map((p) => p.kind);
    expect(new Set(kinds)).toEqual(new Set(['spire', 'mound']));
  });
  it('grows a tree or a bush, and flowers, for each exercise done on a floating island', () => {
    const { growths, sparkles } = island('2026-11-02', 'islands', 7, 'alive', ids(7));
    expect(growths.map((p) => p.id)).toEqual(ids(7));
    expect(new Set(growths.map((p) => p.kind))).toEqual(new Set(['tree', 'bush']));
    expect(sparkles.length).toBeGreaterThan(7);
  });
  it('leaves a missed day bare and calm in both worlds: nothing grows there, and nothing dies', () => {
    for (const day of ['2026-10-16', '2026-11-17']) {
      const quiet = island(day, world(day), 3, 'quiet', []);
      expect(quiet.growths).toEqual([]);
      expect(quiet.sparkles).toEqual([]);
      expect(quiet).not.toHaveProperty('decor');
    }
  });
  it('leaves today bare until an exercise is done, and the days to come bare too', () => {
    for (const mode of ['neutral', 'cloud'] as const) {
      expect(island('2026-10-16', 'floes', 3, mode, ['e0']).growths).toEqual([]);
      expect(island('2026-10-16', 'floes', 3, mode, ['e0']).sparkles).toEqual([]);
      expect(island('2026-11-17', 'islands', 3, mode, ['e0']).growths).toEqual([]);
    }
  });
});

describe('roundPath', () => {
  it('draws a closed curve through every point', () => {
    const d = roundPath([{ x: 10, y: 0 }, { x: 0, y: 10 }, { x: -10, y: 0 }, { x: 0, y: -10 }]);
    expect(d.startsWith('M10 0')).toBe(true);
    expect(d.endsWith('Z')).toBe(true);
    expect(d.match(/C/g)).toHaveLength(4);
    for (const p of ['0 10', '-10 0', '0 -10']) expect(d).toContain(p);
  });
});

describe('islandLayout', () => {
  it('leaves room for a stage\'s sign above the day that starts it', () => {
    const plain = islandLayout([1, 1, 1]);
    const signed = islandLayout([1, 1, 1], [true, false, true]);
    expect(signed[0]).toMatchObject({ stageTop: 0, top: STAGE_GAP });
    expect(signed[1].stageTop).toBeNull();
    expect(signed[2].stageTop).toBe(signed[1].top + signed[1].height);
    expect(signed[2].top).toBe(plain[2].top + 2 * STAGE_GAP);
  });
  it('stacks the islands down the path, each below the last', () => {
    expect(islandLayout([1, 2]).every((l) => l.stageTop === null)).toBe(true);
    const layout = islandLayout([1, 4, 7, 2]);
    layout.slice(1).forEach((l, i) => expect(l.top).toBe(layout[i].top + layout[i].height));
    expect(layout[2].r).toBe(islandRadius(7));
  });
  it('keeps every island within the path\'s width', () => {
    for (const l of islandLayout([1, 2, 3, 4, 5, 6, 7, 7, 1])) {
      expect(l.cx - l.r * MAX_LUMP).toBeGreaterThanOrEqual(8);
      expect(l.cx + l.r * MAX_LUMP).toBeLessThanOrEqual(PATH_WIDTH - 8);
    }
  });
});

describe('skyClouds', () => {
  it('puts a cloud beside each island, on the side it sways away from, the same every time, in the theme\'s world', () => {
    const places = islandLayout([1, 3, 7, 2, 5, 4, 1, 6, 2, 3]);
    for (const w of ['floes', 'islands'] as const) {
      const clouds = skyClouds(w, DAYS, places);
      expect(clouds).toEqual(skyClouds(w, DAYS, places));
      expect(clouds).toHaveLength(DAYS.length);
      clouds.forEach((c, i) => {
        expect(c.x < PATH_WIDTH / 2).toBe(i % 2 === 1);
        expect(c.y).toBeGreaterThanOrEqual(places[i].top);
        expect(c.y).toBeLessThan(places[i].top + places[i].height);
        if (c.world === 'floes') expect([1, 1.3]).toContain(c.size);
        else expect(c.cells.length).toBeGreaterThan(4);
        expect(c.world).toBe(w);
      });
    }
  });
});
