import { describe, expect, it } from 'vitest';
import { exercise, rec, stateWith } from '../test/fixtures';
import { openChest } from './chest';
import { FISH_PER_EXERCISE, goalBonus } from './fish';
import { validateExercise } from './run';

const at = (d: number, h = 18) => new Date(2026, 9, d, h).getTime();
const TODAY = '2026-10-16';
const four = ['a', 'b', 'c', 'd'].map((id) => exercise(id));
/** Validates the exercises in turn, then opens the chest, so their fish are paid. */
const validate = (s: ReturnType<typeof stateWith>, ...ids: string[]) => openChest(ids.reduce((acc, id) => validateExercise(acc, id, at(16)), s));

describe('goalBonus', () => {
  it('is 15 to 30 fish, in steps of 5, the same for a day every time', () => {
    const days = Array.from({ length: 60 }, (_, i) => `2026-${String(10 + Math.floor(i / 30)).padStart(2, '0')}-${String(1 + (i % 28)).padStart(2, '0')}`);
    const bonuses = days.map(goalBonus);
    for (const b of bonuses) expect([15, 20, 25, 30]).toContain(b);
    expect(new Set(bonuses).size).toBeGreaterThan(1);
    expect(goalBonus(TODAY)).toBe(goalBonus(TODAY));
  });
});

describe('fish for exercises', () => {
  it('pays 10 fish for each of the first 3 exercises of a day, then nothing more', () => {
    const s = stateWith({ active: [...four, exercise('e')] });
    expect([1, 2, 3, 4].map((n) => validate(s, ...'abcd'.slice(0, n).split('')).fish)).toEqual([10, 20, 30, 30]);
    expect(FISH_PER_EXERCISE).toBe(10);
  });
  it('pays nothing for a run that does not count', () => {
    const once = validate(stateWith({ active: four }), 'a');
    expect(openChest(validateExercise(once, 'a', at(16, 20))).fish).toBe(once.fish);
  });
  it('adds to what was already saved', () => {
    expect(validate(stateWith({ active: four, fish: 45 }), 'a').fish).toBe(55);
  });
});

describe("today's goal", () => {
  it("opens the chest once today's exercises are all done, with the day's bonus", () => {
    const s = stateWith({ active: [exercise('a'), exercise('b')] });
    const one = validate(s, 'a');
    expect(one.days[TODAY].goal).toBe(false);
    expect(one.fish).toBe(10);
    const both = validate(one, 'b');
    expect(both.days[TODAY].goal).toBe(true);
    expect(both.fish).toBe(20 + goalBonus(TODAY));
  });
  it('opens it once a day, even when an exercise joins today afterwards', () => {
    const done = validate(stateWith({ active: [exercise('a')] }), 'a');
    const fish = done.fish;
    const more = { ...done, schedule: { ...done.schedule, [TODAY]: ['a', 'b'] }, exercises: [...done.exercises, exercise('b')], list: ['a', 'b'] };
    expect(validate(more, 'b').fish).toBe(fish + 10);
  });
  it('still opens on a day with more than 3 exercises, once they are all done', () => {
    const s = stateWith({ active: [...four, exercise('e')] });
    expect(validate(s, 'a', 'b', 'c', 'd', 'e').fish).toBe(30 + goalBonus(TODAY));
  });
  it('keeps a day already done as it was', () => {
    expect(validate(stateWith({ active: four, days: { [TODAY]: rec(['a', 'b', 'c', 'd'], true) } }), 'a').days[TODAY].goal).toBe(true);
  });
});
