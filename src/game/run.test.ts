import { describe, expect, it } from 'vitest';
import { exercise, stateWith } from '../test/fixtures';
import { exerciseSeconds, phases, READY_SECONDS, runOutcome, validateExercise } from './run';

const at = (d: number, h = 18) => new Date(2026, 9, d, h).getTime(); // October 2026, local time
const TODAY = '2026-10-16';
const base = stateWith({ active: [exercise('a'), exercise('b'), exercise('c'), exercise('d')], exercises: [exercise('a'), exercise('b'), exercise('c'), exercise('d'), exercise('old')] });
const validate = (s: typeof base, ...ids: string[]) => ids.reduce((acc, id) => validateExercise(acc, id, at(16)), s);

describe('phases', () => {
  it('gets ready, then runs every set with a rest in between', () => {
    expect(phases(exercise('a', { sets: 2, seconds: 45, restSeconds: 20 }))).toEqual([
      { kind: 'ready', seconds: READY_SECONDS, set: 1 },
      { kind: 'set', seconds: 45, set: 1 },
      { kind: 'rest', seconds: 20, set: 2 },
      { kind: 'set', seconds: 45, set: 2 },
    ]);
  });
  it('gives the sets of an exercise counted in reps no countdown', () => {
    expect(phases(exercise('a', { sets: 2, seconds: 0, reps: 10, restSeconds: 20 })).map((p) => p.seconds)).toEqual([READY_SECONDS, 0, 20, 0]);
  });
  it('leaves out a rest of 0 seconds', () => {
    expect(phases(exercise('a', { sets: 2, seconds: 10, restSeconds: 0 })).map((p) => p.kind)).toEqual(['ready', 'set', 'set']);
  });
});

describe('exerciseSeconds', () => {
  it('adds up the sets and the rests between them, without getting ready', () => {
    expect(exerciseSeconds(exercise('a', { sets: 3, seconds: 30, restSeconds: 30 }))).toBe(150);
    expect(exerciseSeconds(exercise('a', { sets: 1, seconds: 90, restSeconds: 30 }))).toBe(90);
  });
});

describe('validateExercise', () => {
  it('starts today\'s record with the exercise', () => {
    expect(validate(base, 'a').days[TODAY]).toEqual({ done: ['a'], goal: false, pain: [] });
  });
  it('adds each other exercise once, in the order they were done', () => {
    expect(validate(base, 'a', 'b').days[TODAY]).toEqual({ done: ['a', 'b'], goal: false, pain: [] });
    expect(validate(base, 'a', 'b', 'c', 'd').days[TODAY]).toEqual({ done: ['a', 'b', 'c', 'd'], goal: true, pain: [] });
  });
  it('counts an exercise stopped because of pain as done, and remembers why it stopped', () => {
    const s = validateExercise(validate(base, 'a'), 'b', at(16), true);
    expect(s.days[TODAY]).toEqual({ done: ['a', 'b'], goal: false, pain: ['b'] });
    expect(s.chest).toEqual(validate(base, 'a', 'b').chest);
  });
  it('gives nothing more for an exercise done again', () => {
    const once = validate(base, 'a');
    expect(validateExercise(once, 'a', at(16, 20))).toBe(once);
  });
  it('counts on the day it is validated', () => {
    expect(Object.keys(validateExercise(base, 'a', at(17, 0)).days)).toEqual(['2026-10-17']);
  });
  it('ignores an exercise that is not one of today\'s', () => {
    expect(validateExercise(base, 'old', at(16))).toBe(base);
  });
});

describe('runOutcome', () => {
  const s = validate(base, 'a');
  it('says whether a run counts, was already done today, or is not one of today\'s exercises', () => {
    expect(runOutcome(s, 'b', TODAY, TODAY)).toBe('counts');
    expect(runOutcome(s, 'a', TODAY, TODAY)).toBe('again');
    expect(runOutcome(s, 'old', TODAY, TODAY)).toBe('otherDay');
  });
  it('never counts a run started from another day, even of an exercise also on today', () => {
    expect(runOutcome(s, 'b', '2026-10-15', TODAY)).toBe('otherDay');
  });
});
