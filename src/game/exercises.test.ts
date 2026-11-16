import { describe, expect, it } from 'vitest';
import { exercise, rec, stateWith } from '../test/fixtures';
import { canJoinToday, canLeaveToday, exerciseError, exerciseList, removeExercise, saveExercise, setPlan } from './exercises';
import { exercisesOn } from './schedule';
import type { SaveState } from './state';

const TODAY = '2026-10-16';
const TOMORROW = '2026-10-17';
const ADDED_TODAY = new Date(2026, 9, 16, 9).getTime();
const on = (s: SaveState, day: string) => exercisesOn(s.schedule, day);
const BOTH = { today: true, next: true };
const base = stateWith({ active: [exercise('a'), exercise('b')] });
/** A new exercise, made today, with the given plan. */
const withNew = (plan = BOTH, s = base) => saveExercise(s, exercise('n', { addedAt: ADDED_TODAY }), null, TODAY, plan);

describe('exerciseError', () => {
  it('accepts a complete exercise', () => {
    expect(exerciseError(exercise('a'))).toBeNull();
  });
  it('needs a name', () => {
    expect(exerciseError(exercise('a', { name: '   ' }))).toBe('Give the exercise a name.');
  });
  it('needs whole numbers in range', () => {
    expect(exerciseError(exercise('a', { sets: 0 }))).toBe('Sets: from 1 to 20.');
    expect(exerciseError(exercise('a', { sets: 2.5 }))).toBe('Sets: from 1 to 20.');
    expect(exerciseError(exercise('a', { seconds: 0 }))).toBe('Seconds: from 1 to 999.');
    expect(exerciseError(exercise('a', { seconds: 1000 }))).toBe('Seconds: from 1 to 999.');
    expect(exerciseError(exercise('a', { restSeconds: -1 }))).toBe('Rest: from 0 to 600 seconds.');
  });
  it('lasts 2 min at least, sets and rests together', () => {
    expect(exerciseError(exercise('a', { sets: 1, seconds: 119 }))).toBe('2 min at least in all.');
    expect(exerciseError(exercise('a', { sets: 3, seconds: 30, restSeconds: 10 }))).toBe('2 min at least in all.');
    expect(exerciseError(exercise('a', { sets: 1, seconds: 120 }))).toBeNull();
    expect(exerciseError(exercise('a', { sets: 2, seconds: 10, restSeconds: 100 }))).toBeNull();
  });
  it('asks an exercise counted in reps for its reps, with no time to reach', () => {
    expect(exerciseError(exercise('a', { sets: 3, seconds: 0, reps: 10, restSeconds: 0 }))).toBeNull();
    expect(exerciseError(exercise('a', { seconds: 0, reps: 0 }))).toBe('Reps: from 1 to 999.');
    expect(exerciseError(exercise('a', { seconds: 0, reps: 2.5 }))).toBe('Reps: from 1 to 999.');
  });
});

describe('saveExercise', () => {
  it('puts a new exercise on today and the next days, as planned', () => {
    expect([on(withNew(), TODAY), on(withNew(), TOMORROW)]).toEqual([['a', 'b', 'n'], ['a', 'b', 'n']]);
    const later = withNew({ today: false, next: true });
    expect([on(later, TODAY), on(later, TOMORROW)]).toEqual([['a', 'b'], ['a', 'b', 'n']]);
    const once = withNew({ today: true, next: false });
    expect([on(once, TODAY), on(once, TOMORROW)]).toEqual([['a', 'b', 'n'], ['a', 'b']]);
    const paused = withNew({ today: false, next: false });
    expect([paused.list, on(paused, TODAY), on(paused, TOMORROW)]).toEqual([['a', 'b', 'n'], ['a', 'b'], ['a', 'b']]);
  });
  it('trims the texts', () => {
    const s = saveExercise(base, exercise('c', { name: ' Bridge ', instruction: ' Hold it \n' }), null, TODAY, BOTH);
    expect(s.exercises.at(-1)).toMatchObject({ name: 'Bridge', instruction: 'Hold it' });
  });
  it('saves an edit as a new version, leaving the past days with the old one', () => {
    const s = saveExercise(base, exercise('a2'), 'a', TODAY, BOTH);
    expect(s.list).toEqual(['a2', 'b']);
    expect(s.exercises.map((e) => e.id)).toEqual(['a', 'b', 'a2']);
    expect(on(s, TODAY)).toEqual(['a2', 'b']);
    expect(on(s, TOMORROW)).toEqual(['a2', 'b']);
    expect(on(s, '2026-10-15')).toEqual(['a', 'b']);
  });
  it('keeps the old version today when the exercise is already done today', () => {
    const s = saveExercise({ ...base, days: { [TODAY]: rec(['a']) } }, exercise('a2'), 'a', TODAY, BOTH);
    expect(on(s, TODAY)).toEqual(['a', 'b']);
    expect(on(s, TOMORROW)).toEqual(['a2', 'b']);
  });
  it('never lets a new version of an exercise planned before today leave today', () => {
    const s = saveExercise(base, exercise('a2'), 'a', TODAY, BOTH);
    expect(canLeaveToday(s, 'a2', TODAY)).toBe(false);
  });
});

describe('setPlan', () => {
  it('pauses an exercise from tomorrow on, keeping it today', () => {
    const s = setPlan(base, 'a', { today: true, next: false }, TODAY);
    expect([on(s, TODAY), on(s, TOMORROW)]).toEqual([['a', 'b'], ['b']]);
  });
  it('never takes off today an exercise planned before today', () => {
    expect(on(setPlan(base, 'a', { today: false, next: false }, TODAY), TODAY)).toEqual(['a', 'b']);
  });
  it('takes off today an exercise put there today, without touching the next days', () => {
    const s = setPlan(withNew(), 'n', { today: false, next: true }, TODAY);
    expect([on(s, TODAY), on(s, TOMORROW)]).toEqual([['a', 'b'], ['a', 'b', 'n']]);
  });
  it('lets an exercise brought back today leave today again', () => {
    const paused = setPlan(base, 'a', { today: true, next: false }, '2026-10-10');
    const back = setPlan(paused, 'a', BOTH, TODAY);
    expect(on(back, TODAY)).toEqual(['b', 'a']);
    expect(on(setPlan(back, 'a', { today: false, next: true }, TODAY), TODAY)).toEqual(['b']);
  });
  it('counts as planned an exercise set up before today to start today', () => {
    const s = stateWith({ active: [exercise('a'), exercise('c')], schedule: { '2026-10-01': ['a'], [TODAY]: ['a', 'c'] } });
    expect(canLeaveToday(s, 'c', TODAY)).toBe(false);
  });
});

describe('canLeaveToday and canJoinToday', () => {
  it('remembers what was planned for today before its first change', () => {
    const s = withNew();
    expect(s.planned).toEqual({ day: TODAY, ids: ['a', 'b'] });
    expect(canLeaveToday(s, 'a', TODAY)).toBe(false);
    expect(canLeaveToday(s, 'n', TODAY)).toBe(true);
  });
  it('keeps an exercise done today on today', () => {
    expect(canLeaveToday({ ...withNew(), days: { [TODAY]: rec(['n']) } }, 'n', TODAY)).toBe(false);
  });
  it('keeps a new version of an exercise done today off today', () => {
    const s = saveExercise({ ...base, days: { [TODAY]: rec(['a']) } }, exercise('a2'), 'a', TODAY, BOTH);
    expect(canJoinToday(s, 'a2', TODAY)).toBe(false);
    expect(canJoinToday(s, 'b', TODAY)).toBe(true);
  });
});

describe('removeExercise', () => {
  it('takes an exercise put on today today out of today too', () => {
    const s = removeExercise(withNew(), 'n', TODAY);
    expect([s.list, on(s, TODAY)]).toEqual([['a', 'b'], ['a', 'b']]);
  });
  it('leaves today an exercise put there today but already done', () => {
    const s = removeExercise({ ...withNew(), days: { [TODAY]: rec(['n']) } }, 'n', TODAY);
    expect([on(s, TODAY), on(s, TOMORROW)]).toEqual([['a', 'b', 'n'], ['a', 'b']]);
  });
  it('takes a planned exercise out of the list and of the days from tomorrow on', () => {
    const s = removeExercise(base, 'a', TODAY);
    expect(s.list).toEqual(['b']);
    expect([on(s, TODAY), on(s, TOMORROW)]).toEqual([['a', 'b'], ['b']]);
    expect(s.exercises.map((e) => e.id)).toEqual(['a', 'b']);
  });
});

describe('exerciseList', () => {
  it('shows the exercises of the next days first, newest first, then the others', () => {
    const three = stateWith({ active: [exercise('a', { addedAt: 1 }), exercise('b', { addedAt: 2 }), exercise('c', { addedAt: 3 })] });
    const s = setPlan(three, 'c', { today: false, next: false }, '2026-10-10');
    expect(exerciseList(s, TODAY).map((x) => x.exercise.id)).toEqual(['b', 'a', 'c']);
  });
  it('tells each exercise\'s plan, and which ones were put on today today and are not done', () => {
    const s = setPlan(withNew(), 'a', { today: true, next: false }, TODAY);
    expect(exerciseList(s, TODAY).map((x) => [x.exercise.id, x.plan, x.newToday])).toEqual([
      ['n', BOTH, true], ['b', BOTH, false], ['a', { today: true, next: false }, false],
    ]);
    expect(exerciseList({ ...s, days: { [TODAY]: rec(['n']) } }, TODAY)[0].newToday).toBe(false);
  });
});
