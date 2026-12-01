import { describe, expect, it } from 'vitest';
import { exercise, rec, stateWith } from '../test/fixtures';
import { openChest, settleChest } from './chest';
import { goalBonus } from './fish';
import { validateExercise } from './run';

const at = new Date(2026, 9, 16, 18).getTime();
const TODAY = '2026-10-16';
const two = [exercise('a'), exercise('b')];

describe('the chest', () => {
  it('holds what each exercise earned, without paying it yet', () => {
    const one = validateExercise(stateWith({ active: two, fish: 5 }), 'a', at);
    expect(one.fish).toBe(5);
    expect(one.chest).toEqual([{ day: TODAY, id: 'a', first: true, fish: 10, goal: 0, milestone: 0 }]);
    const both = validateExercise(one, 'b', at);
    expect(both.chest[1]).toEqual({ day: TODAY, id: 'b', first: false, fish: 10, goal: goalBonus(TODAY), milestone: 0 });
  });
  it('holds the badge a streak earned, while the badge itself is earned at once', () => {
    const days = { '2026-10-15': rec(), '2026-10-14': rec() };
    const s = validateExercise(stateWith({ active: two, days }), 'a', at);
    expect(s.milestones).toEqual([3]);
    expect(s.chest[0].milestone).toBe(3);
  });
  it('pays everything in it when opened, then is empty', () => {
    const s = validateExercise(validateExercise(stateWith({ active: two, fish: 5 }), 'a', at), 'b', at);
    expect(openChest(s)).toMatchObject({ fish: 5 + 20 + goalBonus(TODAY), chest: [] });
  });
  it('changes nothing when opened empty', () => {
    const s = stateWith({ active: two });
    expect(openChest(s)).toBe(s);
  });
  it('pays what earlier days left in it on its own, and keeps today\'s for the player to open', () => {
    const yesterday = { day: '2026-10-15', id: 'a', first: true, fish: 10, goal: 20, milestone: 3 };
    const today = { day: TODAY, id: 'a', first: true, fish: 10, goal: 0, milestone: 0 };
    const s = stateWith({ active: two, fish: 1, chest: [yesterday, today] });
    expect(settleChest(s, TODAY)).toMatchObject({ fish: 1 + 10 + 20 + 10, chest: [today] });
    const fresh = { ...s, chest: [today] };
    expect(settleChest(fresh, TODAY)).toBe(fresh);
  });
});
