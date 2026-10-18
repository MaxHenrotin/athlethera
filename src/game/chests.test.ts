import { describe, expect, it } from 'vitest';
import { exercise, rec, stateWith } from '../test/fixtures';
import { collectUrl, dayChests, todayChests } from './chests';

const TODAY = '2026-10-16';
/** Six days in a row up to yesterday: today would be the 7th. */
const sixDays = Object.fromEntries([10, 11, 12, 13, 14, 15].map((d) => [`2026-10-${d}`, rec()]));

describe('dayChests', () => {
  it('gives one chest per exercise validated, 3 at most', () => {
    expect([0, 1, 2, 3, 5].map(dayChests)).toEqual([0, 1, 2, 3, 3]);
  });
});

describe('todayChests', () => {
  const two = [exercise('a'), exercise('b')];
  it('counts what every exercise of today would give', () => {
    expect(todayChests(stateWith({ active: two }), TODAY)).toEqual({ earned: 0, max: 2 });
  });
  it('is the same on every day of a streak', () => {
    expect(todayChests(stateWith({ active: two, days: sixDays }), TODAY)).toEqual({ earned: 0, max: 2 });
  });
  it('reads what today already earned', () => {
    expect(todayChests(stateWith({ active: two, days: { [TODAY]: rec(1, ['a']) } }), TODAY)).toEqual({ earned: 1, max: 2 });
  });
  it('also counts an exercise validated today that is not in today\'s list', () => {
    const days = { [TODAY]: rec(2, ['a', 'x']) };
    expect(todayChests(stateWith({ active: two, days }), TODAY)).toEqual({ earned: 2, max: 3 });
  });
  it('is 0/0 without an exercise', () => {
    expect(todayChests(stateWith(), TODAY)).toEqual({ earned: 0, max: 0 });
  });
});

describe('collectUrl', () => {
  it('asks for the total number of chests given today', () => {
    expect(collectUrl('https://athlepolis.com', 2)).toBe('https://athlepolis.com/?reward=athlethera&today=2');
  });
  it('accepts a base address with a trailing slash', () => {
    expect(collectUrl('http://localhost:5173/', 1)).toBe('http://localhost:5173/?reward=athlethera&today=1');
  });
  it('opens Athlepolis without a reward when no chest was given today', () => {
    expect(collectUrl('https://athlepolis.com', 0)).toBe('https://athlepolis.com/');
  });
});
