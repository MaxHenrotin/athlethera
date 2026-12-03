import { describe, expect, it } from 'vitest';
import { BOX, island, islandLayout, islandRadius, MAX_LUMP, PATH_WIDTH, roundPath, seaWaves, SQUASH, STAGE_GAP } from './island';

const DAYS = ['2026-10-16', '2026-10-27', '2026-11-11', '2026-11-29', '2026-12-07', '2026-11-02', '2027-01-01', '2026-12-31', '2026-03-29', '2026-11-17'];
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
    expect(island('2026-10-16', 4, 'alive', ['e1'])).toEqual(island('2026-10-16', 4, 'alive', ['e1']));
    expect(island('2026-10-16', 4, 'alive', [])).not.toEqual(island('2026-10-17', 4, 'alive', []));
  });
  it('has a round, lumpy edge around its centre, never past its widest reach', () => {
    for (const day of DAYS) {
      const r = islandRadius(3);
      const { outline } = island(day, 3, 'neutral', []);
      expect(outline.length).toBeGreaterThan(20);
      for (const p of outline) {
        const d = Math.hypot(p.x, p.y / SQUASH);
        expect(d).toBeGreaterThan(r * 0.85);
        expect(d).toBeLessThan(r * MAX_LUMP + 1);
      }
    }
  });
  it('leaves room for the seal, on the floe or on its rim, clear of the cubes and the snow', () => {
    for (const day of DAYS) {
      for (let n = 1; n <= 7; n++) {
        const { seal, cubes, spires } = island(day, n, 'alive', ids(n));
        expect(seal).not.toBeNull();
        for (const c of cubes) expect(apart(box('seal', seal!), box('cube', c))).toBe(true);
        for (const g of spires) expect(apart(box('seal', seal!), box('spire', g))).toBe(true);
      }
    }
  });
  it('keeps up to 7 exercise cubes inside and apart, and piles up snow for each exercise done without hiding them', () => {
    for (const day of DAYS) {
      for (let n = 1; n <= 7; n++) {
        const r = islandRadius(n);
        const { cubes, spires } = island(day, n, 'alive', ids(n));
        expect(cubes).toHaveLength(n);
        expect(spires).toHaveLength(n);
        for (const p of [...cubes, ...spires]) expect(inside(p, r)).toBe(true);
        const cubeBoxes = cubes.map((c) => box('cube', c));
        cubeBoxes.forEach((a, i) => cubeBoxes.forEach((b, j) => i !== j && expect(apart(a, b)).toBe(true)));
        for (const p of spires) for (const c of cubeBoxes) expect(apart(box('spire', p), c)).toBe(true);
      }
    }
  });
  it('scatters a few cubes instead of lining them up', () => {
    const days = Array.from({ length: 20 }, (_, i) => `2026-11-${String(i + 1).padStart(2, '0')}`);
    const spread = days.filter((day) => {
      const ys = island(day, 3, 'neutral', []).cubes.map((c) => c.y);
      return Math.max(...ys) - Math.min(...ys) > 24;
    });
    expect(spread.length).toBeGreaterThanOrEqual(15);
  });
  it('sets up an ice spire for each exercise done, which keeps its spot when more exercises are done', () => {
    const one = island('2026-10-16', 4, 'alive', ['e2']);
    const three = island('2026-10-16', 4, 'alive', ['e2', 'e0', 'e3']);
    expect(three.spires.map((p) => p.id)).toEqual(['e2', 'e0', 'e3']);
    expect(three.spires[0]).toEqual(one.spires[0]);
  });
  it('covers the floe with snow as the day\'s exercises are done, all of it once every one is', () => {
    expect(island('2026-10-16', 3, 'alive', ['e0']).snow).toBeCloseTo(1 / 3);
    expect(island('2026-10-16', 3, 'alive', ['e0', 'e1']).snow).toBeCloseTo(2 / 3);
    expect(island('2026-10-16', 3, 'alive', ids(3)).snow).toBe(1);
    expect(island('2026-10-16', 2, 'alive', ids(3)).snow).toBe(1);
    for (const mode of ['quiet', 'frozen', 'neutral', 'cloud'] as const) expect(island('2026-10-16', 3, mode, ['e0']).snow).toBe(0);
  });
  it('piles snow in round drifts that spread from one spot as exercises are done, over the whole floe once all are', () => {
    const at = (done: number) => island('2026-10-16', 3, 'alive', ids(done)).drifts;
    const [one, two, all] = [at(1), at(2), at(3)];
    expect(one.length).toBeGreaterThan(0);
    expect(two.length).toBeGreaterThan(one.length);
    expect(all.length).toBeGreaterThan(two.length);
    // What lay there stays: new snow only adds drifts.
    expect(two.slice(0, one.length)).toEqual(one);
    expect(all.slice(0, two.length)).toEqual(two);
    const r = islandRadius(3);
    for (const d of all) expect(Math.hypot(d.x, d.y / SQUASH)).toBeLessThan(r * MAX_LUMP);
    for (const mode of ['quiet', 'frozen', 'neutral', 'cloud'] as const) expect(island('2026-10-16', 3, mode, ['e0']).drifts).toEqual([]);
  });
  it('builds a snowman once every exercise of the day is done, clear of the cubes and the seal', () => {
    expect(island('2026-10-16', 3, 'alive', ['e0', 'e1']).snowman).toBeNull();
    for (const day of DAYS) {
      for (let n = 1; n <= 7; n++) {
        const { snowman, cubes, seal } = island(day, n, 'alive', ids(n));
        expect(snowman).not.toBeNull();
        expect(inside(snowman!, islandRadius(n))).toBe(true);
        for (const c of cubes) expect(apart(box('snowman', snowman!), box('cube', c))).toBe(true);
        expect(apart(box('snowman', snowman!), box('seal', seal!))).toBe(true);
      }
    }
  });
  it('leaves a missed day bare and calm: nothing piles up there, and nothing dies', () => {
    for (const day of ['2026-10-16', '2026-11-17']) {
      const quiet = island(day, 3, 'quiet', []);
      expect(quiet.spires).toEqual([]);
      expect(quiet).not.toHaveProperty('decor');
    }
  });
  it('leaves today bare until an exercise is done, and the days to come bare too', () => {
    for (const mode of ['neutral', 'cloud'] as const) {
      expect(island('2026-10-16', 3, mode, ['e0']).spires).toEqual([]);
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

describe('seaWaves', () => {
  it('scatters a few small waves around each floe, on the path and clear of the floe, the same every time', () => {
    const places = islandLayout([1, 3, 7, 2, 5, 4, 1, 6, 2, 3]);
    const waves = seaWaves(DAYS, places);
    expect(waves).toEqual(seaWaves(DAYS, places));
    expect(waves.length).toBeGreaterThanOrEqual(DAYS.length * 4);
    for (const w of waves) {
      const half = 22 * w.size;
      expect(w.x - half).toBeGreaterThanOrEqual(0);
      expect(w.x + half).toBeLessThanOrEqual(PATH_WIDTH);
      const p = places.find((q) => w.y >= q.top && w.y < q.top + q.height)!;
      expect(p).toBeTruthy();
      // Its nearest end stays outside the floe, its side and base included.
      const dx = Math.max(0, Math.abs(w.x - p.cx) - half) / (p.r * MAX_LUMP);
      const dy = (w.y - p.top - p.cy) / (p.r * SQUASH * MAX_LUMP + 18);
      expect(dx ** 2 + dy ** 2).toBeGreaterThan(1);
      expect(w.delay).toBeGreaterThanOrEqual(0);
    }
  });
});
