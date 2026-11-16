import { describe, expect, it } from 'vitest';
import { exercise } from '../test/fixtures';
import { dayLabel, exerciseSummary, formatSeconds } from './format';

describe('formatSeconds', () => {
  it('reads as minutes and seconds', () => {
    expect(formatSeconds(0)).toBe('0:00');
    expect(formatSeconds(45)).toBe('0:45');
    expect(formatSeconds(75)).toBe('1:15');
  });
});

describe('exerciseSummary', () => {
  it('describes sets, length and rest', () => {
    expect(exerciseSummary(exercise('a'))).toBe('3 sets of 30 s, 30 s rest');
    expect(exerciseSummary(exercise('a', { seconds: 45, restSeconds: 0 }))).toBe('3 sets of 45 s, no rest');
  });
  it('leaves the rest out of a single set', () => {
    expect(exerciseSummary(exercise('a', { sets: 1, seconds: 90 }))).toBe('1 set of 90 s');
    expect(exerciseSummary(exercise('a', { seconds: 0, reps: 12 }))).toBe('3 sets of 12 reps, 30 s rest');
  });
});

describe('dayLabel', () => {
  it('gives the weekday and the date', () => {
    expect(dayLabel('2026-10-16')).toBe('Fri 16');
    expect(dayLabel('2026-11-01')).toBe('Sun 1');
  });
});
