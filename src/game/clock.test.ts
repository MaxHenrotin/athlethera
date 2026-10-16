import { describe, expect, it } from 'vitest';
import { addDays, dayKey, fixedClock } from './clock';

const local = (y: number, m: number, d: number, h = 0, min = 0) => new Date(y, m - 1, d, h, min).getTime();

describe('dayKey', () => {
  it('uses local time, not UTC', () => {
    // 00:30 local on Sep 25 is 22:30 UTC on Sep 24 in Brussels (UTC+2)
    expect(dayKey(local(2026, 9, 25, 0, 30))).toBe('2026-09-25');
    expect(dayKey(local(2026, 9, 24, 23, 59))).toBe('2026-09-24');
  });
  it('keeps the day across a DST change', () => {
    expect(dayKey(local(2026, 3, 29, 3, 30))).toBe('2026-03-29');
    expect(dayKey(local(2026, 10, 25, 23, 30))).toBe('2026-10-25');
  });
});

describe('addDays', () => {
  it('goes back over month, year and DST boundaries', () => {
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31');
    expect(addDays('2026-03-30', -1)).toBe('2026-03-29');
    expect(addDays('2026-10-26', -1)).toBe('2026-10-25');
  });
  it('goes forward several days', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(addDays('2026-10-24', 2)).toBe('2026-10-26');
  });
});

describe('fixedClock', () => {
  it('returns its time', () => expect(fixedClock(42).now()).toBe(42));
});
