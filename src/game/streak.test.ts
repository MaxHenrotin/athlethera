import { describe, expect, it } from 'vitest';
import { rec } from '../test/fixtures';
import { currentStreak, streakOn, todayStreak } from './streak';

const days = (...keys: string[]) => Object.fromEntries(keys.map((k) => [k, rec()]));

describe('streakOn', () => {
  it('counts the finished days in a row ending on the given day', () => {
    expect(streakOn(days('2026-10-14', '2026-10-15', '2026-10-16'), '2026-10-16')).toBe(3);
  });
  it('stops at the first missed day', () => {
    expect(streakOn(days('2026-10-12', '2026-10-14', '2026-10-15'), '2026-10-15')).toBe(2);
  });
  it('is 0 when the day itself has no exercise validated', () => {
    expect(streakOn(days('2026-10-15'), '2026-10-16')).toBe(0);
  });
  it('runs across months and years', () => {
    expect(streakOn(days('2026-12-31', '2027-01-01'), '2027-01-01')).toBe(2);
  });
});

describe('currentStreak', () => {
  it('includes today once an exercise is validated', () => {
    expect(currentStreak(days('2026-10-15', '2026-10-16'), '2026-10-16')).toBe(2);
  });
  it('keeps yesterday\'s streak while today has nothing validated yet', () => {
    expect(currentStreak(days('2026-10-14', '2026-10-15'), '2026-10-16')).toBe(2);
  });
  it('is 0 once a whole day was missed', () => {
    expect(currentStreak(days('2026-10-14'), '2026-10-16')).toBe(0);
  });
});

describe('todayStreak', () => {
  it('is the streak today reaches with an exercise validated', () => {
    expect(todayStreak(days('2026-10-14', '2026-10-15'), '2026-10-16')).toBe(3);
    expect(todayStreak(days('2026-10-15', '2026-10-16'), '2026-10-16')).toBe(2);
    expect(todayStreak(days('2026-10-14'), '2026-10-16')).toBe(1);
  });
});
