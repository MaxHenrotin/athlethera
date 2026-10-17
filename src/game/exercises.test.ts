import { describe, expect, it } from 'vitest';
import { exercise, rec, stateWith } from '../test/fixtures';
import { exerciseError, exerciseList, removeExercise, saveExercise, setActive } from './exercises';
import { exercisesOn } from './schedule';
import type { SaveState } from './state';

const TODAY = '2026-10-16';
const on = (s: SaveState, day: string) => exercisesOn(s.schedule, day);
const base = stateWith({ active: [exercise('a'), exercise('b')] });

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
});

describe('saveExercise', () => {
  it('adds a new exercise to today, or from tomorrow', () => {
    const now = saveExercise(base, exercise('c'), null, TODAY, true);
    expect(now.list).toEqual(['a', 'b', 'c']);
    expect(on(now, TODAY)).toEqual(['a', 'b', 'c']);
    const later = saveExercise(base, exercise('c'), null, TODAY, false);
    expect(on(later, TODAY)).toEqual(['a', 'b']);
    expect(on(later, '2026-10-17')).toEqual(['a', 'b', 'c']);
  });
  it('trims the texts', () => {
    const s = saveExercise(base, exercise('c', { name: ' Bridge ', instruction: ' Hold it \n' }), null, TODAY, true);
    expect(s.exercises.at(-1)).toMatchObject({ name: 'Bridge', instruction: 'Hold it' });
  });
  it('saves an edit as a new version, leaving the past days with the old one', () => {
    const s = saveExercise(base, exercise('a2'), 'a', TODAY, true);
    expect(s.list).toEqual(['a2', 'b']);
    expect(s.exercises.map((e) => e.id)).toEqual(['a', 'b', 'a2']);
    expect(on(s, TODAY)).toEqual(['a2', 'b']);
    expect(on(s, '2026-10-15')).toEqual(['a', 'b']);
  });
  it('keeps today\'s version until tomorrow when asked', () => {
    const s = saveExercise(base, exercise('a2'), 'a', TODAY, false);
    expect(on(s, TODAY)).toEqual(['a', 'b']);
    expect(on(s, '2026-10-17')).toEqual(['a2', 'b']);
  });
  it('never applies today an edit of an exercise already done today', () => {
    const s = saveExercise({ ...base, days: { [TODAY]: rec(1, ['a']) } }, exercise('a2'), 'a', TODAY, true);
    expect(on(s, TODAY)).toEqual(['a', 'b']);
    expect(on(s, '2026-10-17')).toEqual(['a2', 'b']);
  });
  it('keeps a paused exercise paused', () => {
    const paused = setActive(base, 'a', false, TODAY);
    expect(on(saveExercise(paused, exercise('a2'), 'a', TODAY, false), '2026-10-17')).toEqual(['b']);
  });
});

describe('setActive', () => {
  it('pauses an exercise from tomorrow on', () => {
    const s = setActive(base, 'a', false, TODAY);
    expect(on(s, TODAY)).toEqual(['a', 'b']);
    expect(on(s, '2026-10-17')).toEqual(['b']);
    expect(s.list).toEqual(['a', 'b']);
  });
  it('brings it back from today on', () => {
    const later = setActive(setActive(base, 'a', false, '2026-10-10'), 'a', true, TODAY);
    expect(on(later, '2026-10-12')).toEqual(['b']);
    expect(on(later, TODAY)).toEqual(['b', 'a']);
  });
});

const ADDED_TODAY = new Date(2026, 9, 16, 9).getTime();

describe('removeExercise', () => {
  it('takes an exercise added today out of today too', () => {
    const s = removeExercise(saveExercise(base, exercise('n', { addedAt: ADDED_TODAY }), null, TODAY, true), 'n', TODAY);
    expect(on(s, TODAY)).toEqual(['a', 'b']);
    expect(s.list).toEqual(['a', 'b']);
  });
  it('leaves today an exercise added today but already done today', () => {
    const added = saveExercise(base, exercise('n', { addedAt: ADDED_TODAY }), null, TODAY, true);
    const s = removeExercise({ ...added, days: { [TODAY]: rec(1, ['n']) } }, 'n', TODAY);
    expect(on(s, TODAY)).toEqual(['a', 'b', 'n']);
    expect(on(s, '2026-10-17')).toEqual(['a', 'b']);
  });
  it('takes it out of the list and of the days from tomorrow on', () => {
    const s = removeExercise(base, 'a', TODAY);
    expect(s.list).toEqual(['b']);
    expect(on(s, TODAY)).toEqual(['a', 'b']);
    expect(on(s, '2026-10-17')).toEqual(['b']);
    expect(s.exercises.map((e) => e.id)).toEqual(['a', 'b']);
  });
});

describe('exerciseList', () => {
  it('shows the newest first and the paused ones last', () => {
    const s = setActive(stateWith({ active: [exercise('a', { addedAt: 1 }), exercise('b', { addedAt: 2 }), exercise('c', { addedAt: 3 })] }), 'c', false, '2026-10-10');
    expect(exerciseList(s, TODAY).map((x) => [x.exercise.id, x.active])).toEqual([['b', true], ['a', true], ['c', false]]);
  });
  it('tells which exercises were added today and are not done yet', () => {
    const s = saveExercise(base, exercise('n', { addedAt: ADDED_TODAY }), null, TODAY, true);
    expect(exerciseList(s, TODAY).map((x) => [x.exercise.id, x.newToday])).toEqual([['n', true], ['a', false], ['b', false]]);
    const done = { ...s, days: { [TODAY]: rec(1, ['n']) } };
    expect(exerciseList(done, TODAY).find((x) => x.exercise.id === 'n')?.newToday).toBe(false);
  });
  it('tells which paused exercises are still in today\'s list', () => {
    const s = setActive(base, 'a', false, TODAY);
    expect(exerciseList(s, TODAY).find((x) => x.exercise.id === 'a')).toMatchObject({ active: false, pausedFromTomorrow: true });
  });
});
