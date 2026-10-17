import { describe, expect, it } from 'vitest';
import { addFrom, exercisesOn, removeFrom, replaceFrom, setOn, tooManyActive } from './schedule';
import { stateWith } from '../test/fixtures';

const schedule = { '2026-10-01': ['a'], '2026-10-10': ['a', 'b'], '2026-10-20': ['b'] };

describe('exercisesOn', () => {
  it('reads the latest entry on or before the day', () => {
    expect(exercisesOn(schedule, '2026-10-01')).toEqual(['a']);
    expect(exercisesOn(schedule, '2026-10-15')).toEqual(['a', 'b']);
    expect(exercisesOn(schedule, '2026-12-01')).toEqual(['b']);
  });
  it('is empty before the first entry', () => {
    expect(exercisesOn(schedule, '2026-09-30')).toEqual([]);
  });
});

describe('changes from a day on', () => {
  it('adds an exercise to that day and every later entry', () => {
    expect(addFrom(schedule, '2026-10-15', 'c')).toEqual({
      '2026-10-01': ['a'], '2026-10-10': ['a', 'b'], '2026-10-15': ['a', 'b', 'c'], '2026-10-20': ['b', 'c'],
    });
  });
  it('never adds an exercise twice', () => {
    expect(addFrom(schedule, '2026-10-10', 'b')['2026-10-10']).toEqual(['a', 'b']);
  });
  it('removes an exercise from that day on, leaving the days before', () => {
    expect(removeFrom(schedule, '2026-10-12', 'a')).toEqual({
      '2026-10-01': ['a'], '2026-10-10': ['a', 'b'], '2026-10-12': ['b'], '2026-10-20': ['b'],
    });
  });
  it('replaces a version by another in place', () => {
    expect(replaceFrom(schedule, '2026-10-10', 'a', 'a2')).toEqual({
      '2026-10-01': ['a'], '2026-10-10': ['a2', 'b'], '2026-10-20': ['b'],
    });
  });
});

describe('setOn', () => {
  it('adds or removes an exercise on that day only', () => {
    const added = setOn(schedule, '2026-10-12', 'c', true);
    expect(['2026-10-11', '2026-10-12', '2026-10-13'].map((d) => exercisesOn(added, d))).toEqual([['a', 'b'], ['a', 'b', 'c'], ['a', 'b']]);
    expect(exercisesOn(setOn(schedule, '2026-10-12', 'a', false), '2026-10-12')).toEqual(['b']);
    expect(exercisesOn(setOn(schedule, '2026-10-12', 'a', false), '2026-10-13')).toEqual(['a', 'b']);
  });
});

describe('tooManyActive', () => {
  const ids = (n: number) => Array.from({ length: n }, (_, i) => `e${i}`);
  it('allows 7 exercises a day', () => {
    expect(tooManyActive(stateWith({ schedule: { '2026-10-01': ids(7) } }), '2026-10-16')).toBe(false);
  });
  it('refuses 8, today or on a day to come', () => {
    expect(tooManyActive(stateWith({ schedule: { '2026-10-01': ids(8) } }), '2026-10-16')).toBe(true);
    expect(tooManyActive(stateWith({ schedule: { '2026-10-01': ids(7), '2026-10-17': ids(8) } }), '2026-10-16')).toBe(true);
  });
  it('ignores the days already past', () => {
    expect(tooManyActive(stateWith({ schedule: { '2026-10-01': ids(8), '2026-10-10': ids(2) } }), '2026-10-16')).toBe(false);
  });
});
