import { describe, expect, it } from 'vitest';
import { exercise, rec, stateWith } from '../test/fixtures';
import { todayProgress } from './progress';

const TODAY = '2026-10-16';
const two = [exercise('a'), exercise('b')];

describe('todayProgress', () => {
  it('counts the exercises of today, none done yet', () => {
    expect(todayProgress(stateWith({ active: two }), TODAY)).toEqual({ done: 0, total: 2 });
  });
  it('reads what is done today', () => {
    expect(todayProgress(stateWith({ active: two, days: { [TODAY]: rec(['a']) } }), TODAY)).toEqual({ done: 1, total: 2 });
  });
  it('also counts an exercise done today that is not in today\'s list', () => {
    expect(todayProgress(stateWith({ active: two, days: { [TODAY]: rec(['a', 'x']) } }), TODAY)).toEqual({ done: 2, total: 3 });
  });
  it('is 0/0 without an exercise', () => {
    expect(todayProgress(stateWith(), TODAY)).toEqual({ done: 0, total: 0 });
  });
});
