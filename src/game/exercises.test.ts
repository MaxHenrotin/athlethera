import { describe, expect, it } from 'vitest';
import { exercise, stateWith } from '../test/fixtures';
import { exerciseError, moveExercise, removeExercise, saveExercise } from './exercises';

const ids = (s: { exercises: { id: string }[] }) => s.exercises.map((e) => e.id);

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
    expect(exerciseError(exercise('a', { amount: 0 }))).toBe('Reps: from 1 to 999.');
    expect(exerciseError(exercise('a', { kind: 'time', amount: 1000 }))).toBe('Seconds: from 1 to 999.');
    expect(exerciseError(exercise('a', { restSeconds: -1 }))).toBe('Rest: from 0 to 600 seconds.');
  });
});

describe('saveExercise', () => {
  it('adds a new exercise at the end', () => {
    const s = saveExercise(stateWith({ exercises: [exercise('a')] }), exercise('b'));
    expect(ids(s)).toEqual(['a', 'b']);
  });
  it('replaces an existing one in place', () => {
    const s = saveExercise(stateWith({ exercises: [exercise('a'), exercise('b')] }), exercise('a', { name: 'Bridge' }));
    expect(ids(s)).toEqual(['a', 'b']);
    expect(s.exercises[0].name).toBe('Bridge');
  });
  it('trims the texts', () => {
    const s = saveExercise(stateWith(), exercise('a', { name: ' Bridge ', instruction: ' Hold it \n' }));
    expect(s.exercises[0]).toMatchObject({ name: 'Bridge', instruction: 'Hold it' });
  });
});

describe('moveExercise', () => {
  const s = stateWith({ exercises: [exercise('a'), exercise('b'), exercise('c')] });
  it('moves an exercise up or down', () => {
    expect(ids(moveExercise(s, 'b', -1))).toEqual(['b', 'a', 'c']);
    expect(ids(moveExercise(s, 'b', 1))).toEqual(['a', 'c', 'b']);
  });
  it('leaves the list alone at either end', () => {
    expect(ids(moveExercise(s, 'a', -1))).toEqual(['a', 'b', 'c']);
    expect(ids(moveExercise(s, 'c', 1))).toEqual(['a', 'b', 'c']);
  });
});

describe('removeExercise', () => {
  it('removes it from the list', () => {
    expect(ids(removeExercise(stateWith({ exercises: [exercise('a'), exercise('b')] }), 'a'))).toEqual(['b']);
  });
  it('takes it out of a running session, keeping the current exercise', () => {
    const session = { day: '2026-10-16', queue: ['a', 'b', 'c'], index: 1, setsDone: 2, done: ['a'], skipped: [] };
    const s = removeExercise(stateWith({ exercises: [exercise('a'), exercise('b'), exercise('c')], session }), 'a');
    expect(s.session).toEqual({ ...session, queue: ['b', 'c'], index: 0, done: [] });
  });
  it('restarts the sets when the current exercise is removed', () => {
    const session = { day: '2026-10-16', queue: ['a', 'b'], index: 0, setsDone: 2, done: [], skipped: [] };
    const s = removeExercise(stateWith({ exercises: [exercise('a'), exercise('b')], session }), 'a');
    expect(s.session).toEqual({ ...session, queue: ['b'], index: 0, setsDone: 0 });
  });
});
