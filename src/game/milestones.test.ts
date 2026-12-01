import { describe, expect, it } from 'vitest';
import { exercise, rec, stateWith } from '../test/fixtures';
import { openChest } from './chest';
import { MILESTONES, milestoneBonus } from './milestones';
import { validateExercise } from './run';

const at = new Date(2026, 9, 16, 18).getTime();
const before = (n: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`2026-10-${15 - i}`, rec()]));
const two = [exercise('a'), exercise('b')];

describe('milestones', () => {
  it('are 3, 7, 14, 30, 50 and 100 days, each with its bonus', () => {
    expect(MILESTONES).toEqual([3, 7, 14, 30, 50, 100]);
    expect(MILESTONES.map(milestoneBonus)).toEqual([10, 20, 30, 50, 75, 100]);
  });
  it('earns the badge and its fish when today\'s first exercise reaches one', () => {
    const s = validateExercise(stateWith({ active: two, days: before(2) }), 'a', at);
    expect(s.milestones).toEqual([3]);
    expect(openChest(s).fish).toBe(10 + 10);
  });
  it('earns nothing between milestones, nor for a second exercise of the day', () => {
    expect(validateExercise(stateWith({ active: two, days: before(3) }), 'a', at).milestones).toEqual([]);
    const once = validateExercise(stateWith({ active: two, days: before(2) }), 'a', at);
    expect(validateExercise(once, 'b', at).milestones).toEqual([3]);
  });
  it('earns a badge once, even when a later streak reaches it again', () => {
    const s = validateExercise(stateWith({ active: two, days: before(2), milestones: [3] }), 'a', at);
    expect(openChest(s)).toMatchObject({ milestones: [3], fish: 10 });
  });
  it('counts the days an ice block covered as kept, not as done', () => {
    const days = { '2026-10-13': rec(), '2026-10-14': rec() };
    const s = validateExercise(stateWith({ active: two, days, frozen: ['2026-10-15'] }), 'a', at);
    expect(s.milestones).toEqual([3]);
  });
});
