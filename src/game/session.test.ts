import { describe, expect, it } from 'vitest';
import { exercise, stateWith } from '../test/fixtures';
import { completeSet, currentExercise, previousExercise, skipExercise, startSession, todaySession } from './session';
import type { DayRecord, SaveState } from './state';

const at = (d: number, h = 18) => new Date(2026, 9, d, h).getTime(); // October 2026, local time
const TODAY = '2026-10-16';
const rec = (chests = 1): DayRecord => ({ finishedAt: 0, chests, done: ['a'], skipped: [] });
const base = stateWith({ exercises: [exercise('a', { sets: 2 }), exercise('b', { sets: 1 }), exercise('p', { active: false })] });
const started = startSession(base, at(16));

const steps = (s: SaveState, ...fns: ((s: SaveState, now: number) => SaveState)[]) => fns.reduce((acc, f) => f(acc, at(16)), s);

describe('startSession', () => {
  it('queues the active exercises in list order', () => {
    expect(started.session).toEqual({ day: TODAY, queue: ['a', 'b'], index: 0, setsDone: 0, done: [], skipped: [] });
    expect(currentExercise(started)?.id).toBe('a');
  });
  it('resumes today\'s session instead of restarting it', () => {
    const half = completeSet(started, at(16));
    expect(startSession(half, at(16, 20))).toBe(half);
  });
  it('replaces a session left from an earlier day', () => {
    const old = completeSet(startSession(base, at(15)), at(15));
    expect(startSession(old, at(16)).session).toEqual(started.session);
  });
  it('does nothing once today is finished', () => {
    const done = stateWith({ ...base, days: { [TODAY]: rec() } });
    expect(startSession(done, at(16))).toBe(done);
  });
  it('does nothing without an active exercise', () => {
    const none = stateWith({ exercises: [exercise('p', { active: false })] });
    expect(startSession(none, at(16))).toBe(none);
  });
});

describe('todaySession', () => {
  it('drops a session from an earlier day', () => {
    expect(todaySession(started, at(17, 0))).toBeNull();
    expect(todaySession(started, at(16, 23))).toBe(started.session);
  });
});

describe('completeSet', () => {
  it('counts sets, then moves to the next exercise', () => {
    const one = completeSet(started, at(16));
    expect(one.session).toMatchObject({ index: 0, setsDone: 1, done: [] });
    const two = completeSet(one, at(16));
    expect(two.session).toMatchObject({ index: 1, setsDone: 0, done: ['a'] });
    expect(currentExercise(two)?.id).toBe('b');
  });
  it('finishes the session after the last exercise and gives a chest', () => {
    const end = steps(started, completeSet, completeSet, completeSet);
    expect(end.session).toBeNull();
    expect(end.days[TODAY]).toEqual({ finishedAt: at(16), chests: 1, done: ['a', 'b'], skipped: [] });
  });
  it('gives the streak bonus on the 7th day in a row', () => {
    const days = Object.fromEntries([10, 11, 12, 13, 14, 15].map((d) => [`2026-10-${d}`, rec()]));
    const end = steps(startSession({ ...base, days }, at(16)), completeSet, completeSet, completeSet);
    expect(end.days[TODAY].chests).toBe(2);
  });
  it('drops a session that ran past midnight', () => {
    expect(completeSet(started, at(17, 0)).session).toBeNull();
    expect(completeSet(started, at(17, 0)).days).toEqual({});
  });
});

describe('skipExercise', () => {
  it('moves on and remembers the skipped exercise', () => {
    const s = steps(started, completeSet, skipExercise);
    expect(s.session).toMatchObject({ index: 1, setsDone: 0, done: [], skipped: ['a'] });
  });
  it('still finishes the day when at least one exercise was done', () => {
    const end = steps(started, skipExercise, completeSet);
    expect(end.days[TODAY]).toMatchObject({ done: ['b'], skipped: ['a'], chests: 1 });
  });
  it('gives nothing when every exercise was skipped', () => {
    const end = steps(started, skipExercise, skipExercise);
    expect(end.session).toBeNull();
    expect(end.days).toEqual({});
  });
});

describe('previousExercise', () => {
  it('goes back to the previous exercise and starts its sets again', () => {
    const s = steps(started, completeSet, completeSet, previousExercise);
    expect(s.session).toMatchObject({ index: 0, setsDone: 0, done: [], skipped: [] });
  });
  it('does nothing on the first exercise', () => {
    const one = completeSet(started, at(16));
    expect(previousExercise(one, at(16))).toBe(one);
  });
  it('forgets that the previous exercise was skipped', () => {
    const s = steps(started, skipExercise, previousExercise);
    expect(s.session).toMatchObject({ index: 0, skipped: [] });
  });
});
