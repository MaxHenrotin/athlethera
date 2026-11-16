import { describe, expect, it } from 'vitest';
import { exercise, rec, stateWith } from '../test/fixtures';
import { saveExercise, setPlan } from './exercises';
import { FUTURE_DAYS, pathDays } from './path';

const TODAY = '2026-10-16';
const ab = stateWith({ active: [exercise('a'), exercise('b')], firstDay: '2026-10-14', from: '2026-10-14' });

describe('pathDays', () => {
  it('starts on the first day, ends three weeks ahead', () => {
    const days = pathDays(ab, TODAY);
    expect(days[0].day).toBe('2026-10-14');
    expect(days.at(-1)?.day).toBe('2026-11-06');
    expect(days.length).toBe(3 + FUTURE_DAYS);
  });
  it('starts today on a fresh save', () => {
    expect(pathDays(stateWith({ firstDay: null }), TODAY)[0]).toMatchObject({ day: TODAY, status: 'today', isToday: true, exercises: [] });
  });
  it('marks each exercise of a past day done or missed, and the day itself', () => {
    const days = pathDays({ ...ab, days: { '2026-10-14': rec(['b']) } }, TODAY);
    expect(days[0]).toEqual({
      day: '2026-10-14', status: 'done', isToday: false,
      exercises: [{ id: 'a', status: 'missed', fresh: false }, { id: 'b', status: 'done', fresh: false }],
    });
    expect(days[1]).toMatchObject({ status: 'missed', exercises: [{ id: 'a', status: 'missed' }, { id: 'b', status: 'missed' }] });
  });
  it('shows today\'s exercises to do, and today done once one is validated', () => {
    expect(pathDays(ab, TODAY)[2]).toMatchObject({ status: 'today', exercises: [{ id: 'a', status: 'todo' }, { id: 'b', status: 'todo' }] });
    const done = pathDays({ ...ab, days: { [TODAY]: rec(['a']) } }, TODAY)[2];
    expect(done).toMatchObject({ status: 'done', isToday: true, exercises: [{ id: 'a', status: 'done' }, { id: 'b', status: 'todo' }] });
  });
  it('tells an exercise stopped because of pain from one done to the end', () => {
    const today = pathDays({ ...ab, days: { [TODAY]: rec(['a', 'b'], false, ['b']) } }, TODAY)[2];
    expect(today.exercises).toMatchObject([{ id: 'a', status: 'done' }, { id: 'b', status: 'pain' }]);
  });
  it('marks today\'s exercises that were put there today', () => {
    const fresh = saveExercise(ab, exercise('n'), null, TODAY, { today: true, next: true });
    expect(pathDays(fresh, TODAY)[2].exercises).toEqual([
      { id: 'a', status: 'todo', fresh: false }, { id: 'b', status: 'todo', fresh: false }, { id: 'n', status: 'todo', fresh: true },
    ]);
    const done = pathDays({ ...fresh, days: { [TODAY]: rec(['n']) } }, TODAY)[2].exercises;
    expect(done.find((e) => e.id === 'n')).toEqual({ id: 'n', status: 'done', fresh: false });
  });
  it('shows a missed day an ice block covered as frozen', () => {
    const days = pathDays({ ...ab, frozen: ['2026-10-15'] }, TODAY);
    expect(days[1]).toMatchObject({ day: '2026-10-15', status: 'frozen', exercises: [{ id: 'a', status: 'missed' }, { id: 'b', status: 'missed' }] });
    expect(days[0].status).toBe('missed');
  });
  it('locks the days to come, with the exercises they will have', () => {
    const days = pathDays(setPlan(ab, 'a', { today: true, next: false }, TODAY), TODAY);
    expect(days[3]).toMatchObject({ day: '2026-10-17', status: 'locked', exercises: [{ id: 'b', status: 'locked' }] });
  });
  it('keeps an exercise validated on a day it is no longer scheduled', () => {
    const days = pathDays({ ...ab, days: { '2026-10-14': rec(['x']) } }, TODAY);
    expect(days[0].exercises.map((e) => e.id)).toEqual(['a', 'b', 'x']);
  });
});
