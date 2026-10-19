import { describe, expect, it } from 'vitest';
import { rec, stateWith } from '../test/fixtures';
import { buyFreeze, coverMissedDays, FREEZE_PRICE, MAX_FREEZES } from './freeze';

const TODAY = '2026-10-16';
const days = (...keys: string[]) => Object.fromEntries(keys.map((k) => [k, rec()]));

describe('buyFreeze', () => {
  it('trades 50 fish for an ice block', () => {
    expect(FREEZE_PRICE).toBe(50);
    expect(buyFreeze(stateWith({ fish: 70 }))).toMatchObject({ fish: 20, freezes: 1 });
  });
  it('holds 2 at most', () => {
    expect(MAX_FREEZES).toBe(2);
    const full = stateWith({ fish: 500, freezes: 2 });
    expect(buyFreeze(full)).toBe(full);
  });
  it('needs the fish', () => {
    const poor = stateWith({ fish: 49 });
    expect(buyFreeze(poor)).toBe(poor);
  });
});

describe('coverMissedDays', () => {
  it('covers yesterday with an ice block when it was missed, so the streak holds', () => {
    const s = stateWith({ days: days('2026-10-13', '2026-10-14'), freezes: 1 });
    expect(coverMissedDays(s, TODAY)).toMatchObject({ frozen: ['2026-10-15'], freezes: 0 });
  });
  it('covers every missed day in a row when there are enough ice blocks', () => {
    const s = stateWith({ days: days('2026-10-13'), freezes: 2 });
    expect(coverMissedDays(s, TODAY)).toMatchObject({ frozen: ['2026-10-14', '2026-10-15'], freezes: 0 });
  });
  it('spends none when they could not save the streak', () => {
    const s = stateWith({ days: days('2026-10-12'), freezes: 2 });
    expect(coverMissedDays(s, TODAY)).toBe(s);
  });
  it('spends none without a streak to save, or with nothing missed', () => {
    expect(coverMissedDays(stateWith({ freezes: 2 }), TODAY)).toEqual(stateWith({ freezes: 2 }));
    const kept = stateWith({ days: days('2026-10-15'), freezes: 1 });
    expect(coverMissedDays(kept, TODAY)).toBe(kept);
  });
  it('builds on days already covered', () => {
    const s = stateWith({ days: days('2026-10-13'), frozen: ['2026-10-14'], freezes: 1 });
    expect(coverMissedDays(s, TODAY)).toMatchObject({ frozen: ['2026-10-14', '2026-10-15'], freezes: 0 });
  });
});
