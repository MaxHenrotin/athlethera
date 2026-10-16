import { describe, expect, it } from 'vitest';
import { currentStreak, streakOn } from './streak';
import type { DayRecord } from './state';

const rec: DayRecord = { finishedAt: 0, chests: 1, done: ['a'], skipped: [] };
const days = (...keys: string[]) => Object.fromEntries(keys.map((k) => [k, rec]));

describe('streakOn', () => {
  it('counts the finished days in a row ending on the given day', () => {
    expect(streakOn(days('2026-10-14', '2026-10-15', '2026-10-16'), '2026-10-16')).toBe(3);
  });
  it('stops at the first missed day', () => {
    expect(streakOn(days('2026-10-12', '2026-10-14', '2026-10-15'), '2026-10-15')).toBe(2);
  });
  it('is 0 when the day itself is not finished', () => {
    expect(streakOn(days('2026-10-15'), '2026-10-16')).toBe(0);
  });
  it('runs across months and years', () => {
    expect(streakOn(days('2026-12-31', '2027-01-01'), '2027-01-01')).toBe(2);
  });
});

describe('currentStreak', () => {
  it('includes today once today is finished', () => {
    expect(currentStreak(days('2026-10-15', '2026-10-16'), '2026-10-16')).toBe(2);
  });
  it('keeps yesterday\'s streak while today is still to do', () => {
    expect(currentStreak(days('2026-10-14', '2026-10-15'), '2026-10-16')).toBe(2);
  });
  it('is 0 once a whole day was missed', () => {
    expect(currentStreak(days('2026-10-14'), '2026-10-16')).toBe(0);
  });
});
