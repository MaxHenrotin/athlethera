import { describe, expect, it } from 'vitest';
import { LILY, lilies, POND } from './pond';

describe('lilies', () => {
  it('places the same lilies at the same spots for a given day', () => {
    expect(lilies('2026-10-16', 4)).toEqual(lilies('2026-10-16', 4));
    expect(lilies('2026-10-16', 4)).not.toEqual(lilies('2026-10-17', 4));
  });
  it('keeps up to 7 lilies apart and inside the pond', () => {
    for (const day of ['2026-10-16', '2026-11-02', '2027-01-01', '2026-12-31']) {
      for (let n = 0; n <= 7; n++) {
        const spots = lilies(day, n);
        expect(spots).toHaveLength(n);
        for (const a of spots) {
          expect(Math.hypot(a.x, a.y) + LILY / 2).toBeLessThanOrEqual(POND / 2 - 6);
          for (const b of spots) if (a !== b) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(LILY + 2);
        }
      }
    }
  });
});
