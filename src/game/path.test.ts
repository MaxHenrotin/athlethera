import { describe, expect, it } from 'vitest';
import { exercise, rec, stateWith } from '../test/fixtures';
import { setActive } from './exercises';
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
    const days = pathDays({ ...ab, days: { '2026-10-14': rec(1, ['b']) } }, TODAY);
    expect(days[0]).toEqual({
      day: '2026-10-14', status: 'done', isToday: false, bonus: 0,
      exercises: [{ id: 'a', status: 'missed', fresh: false }, { id: 'b', status: 'done', fresh: false }],
    });
    expect(days[1]).toMatchObject({ status: 'missed', exercises: [{ id: 'a', status: 'missed' }, { id: 'b', status: 'missed' }] });
  });
  it('shows today\'s exercises to do, and today done once one is validated', () => {
    expect(pathDays(ab, TODAY)[2]).toMatchObject({ status: 'today', exercises: [{ id: 'a', status: 'todo' }, { id: 'b', status: 'todo' }] });
    const done = pathDays({ ...ab, days: { [TODAY]: rec(1, ['a']) } }, TODAY)[2];
    expect(done).toMatchObject({ status: 'done', isToday: true, exercises: [{ id: 'a', status: 'done' }, { id: 'b', status: 'todo' }] });
  });
  it('marks today\'s exercises that were added today', () => {
    const fresh = { ...ab, exercises: [...ab.exercises, exercise('n', { addedAt: new Date(2026, 9, 16, 9).getTime() })], schedule: { ...ab.schedule, [TODAY]: ['a', 'b', 'n'] } };
    expect(pathDays(fresh, TODAY)[2].exercises).toEqual([
      { id: 'a', status: 'todo', fresh: false }, { id: 'b', status: 'todo', fresh: false }, { id: 'n', status: 'todo', fresh: true },
    ]);
    const done = pathDays({ ...fresh, days: { [TODAY]: rec(1, ['n']) } }, TODAY)[2].exercises;
    expect(done.find((e) => e.id === 'n')).toEqual({ id: 'n', status: 'done', fresh: false });
  });
  it('locks the days to come, with the exercises they will have', () => {
    const days = pathDays(setActive(ab, 'a', false, TODAY), TODAY);
    expect(days[3]).toMatchObject({ day: '2026-10-17', status: 'locked', exercises: [{ id: 'b', status: 'locked' }] });
  });
  it('keeps an exercise validated on a day it is no longer scheduled', () => {
    const days = pathDays({ ...ab, days: { '2026-10-14': rec(1, ['x']) } }, TODAY);
    expect(days[0].exercises.map((e) => e.id)).toEqual(['a', 'b', 'x']);
  });
  it('marks the streak bonuses, past and to come', () => {
    // 5 days done up to yesterday: today is day 6, tomorrow day 7 (+1 chest).
    const done = Object.fromEntries(['11', '12', '13', '14', '15'].map((d) => [`2026-10-${d}`, rec()]));
    const ahead = pathDays(stateWith({ firstDay: '2026-10-11', days: done }), TODAY).filter((d) => d.day >= TODAY).map((d) => d.bonus);
    expect(ahead.slice(0, 8)).toEqual([0, 1, 0, 0, 0, 0, 0, 0]);
    const week = Object.fromEntries(['09', '10', '11', '12', '13', '14', '15'].map((d) => [`2026-10-${d}`, rec()]));
    const past = pathDays(stateWith({ firstDay: '2026-10-09', days: week }), TODAY).filter((d) => d.day < TODAY).map((d) => d.bonus);
    expect(past).toEqual([0, 0, 0, 0, 0, 0, 1]);
  });
});
