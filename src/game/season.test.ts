import { describe, expect, it } from 'vitest';
import { addDays } from './clock';
import { season } from './season';

describe('season', () => {
  it('turns every Monday, from the floes to the floating islands and back', () => {
    expect(season('2026-10-12')).toBe('floes');
    expect(season('2026-10-18')).toBe('floes');
    expect(season('2026-10-19')).toBe('islands');
    expect(season('2026-10-25')).toBe('islands');
    expect(season('2026-10-26')).toBe('floes');
  });
  it('keeps a whole week, Monday to Sunday, in one season, across the new year and DST', () => {
    for (const monday of ['2026-03-23', '2026-10-19', '2026-12-28']) {
      const week = Array.from({ length: 7 }, (_, i) => season(addDays(monday, i)));
      expect(new Set(week).size).toBe(1);
      expect(season(addDays(monday, 7))).not.toBe(week[0]);
    }
  });
});
