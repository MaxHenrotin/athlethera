import { describe, expect, it } from 'vitest';
import { exercise, rec, stateWith } from '../test/fixtures';
import { chestsForStreak, collectUrl, dayChests, MAX_CHESTS_PER_DAY, todayChests } from './chests';

const TODAY = '2026-10-16';
/** Six days in a row up to yesterday: today would be the 7th. */
const sixDays = Object.fromEntries([10, 11, 12, 13, 14, 15].map((d) => [`2026-10-${d}`, rec()]));

describe('chestsForStreak', () => {
  it('gives one chest on an ordinary day', () => {
    for (const s of [1, 2, 6, 8, 13, 29, 31]) expect(chestsForStreak(s)).toBe(1);
  });
  it('gives two chests every 7th day of a streak', () => {
    for (const s of [7, 14, 21, 28, 35]) expect(chestsForStreak(s)).toBe(2);
  });
  it('gives three chests every 30th day, even when it is also a 7th day', () => {
    for (const s of [30, 60, 90, 210]) expect(chestsForStreak(s)).toBe(3);
  });
  it('never gives more than the daily maximum', () => {
    for (let s = 1; s <= 500; s++) expect(chestsForStreak(s)).toBeLessThanOrEqual(MAX_CHESTS_PER_DAY);
  });
});

describe('dayChests', () => {
  it('gives one chest per exercise validated', () => {
    expect([0, 1, 2, 3].map((n) => dayChests(n, 1))).toEqual([0, 1, 2, 3]);
  });
  it('adds the streak bonus with the first exercise', () => {
    expect(dayChests(1, 7)).toBe(2);
    expect(dayChests(1, 30)).toBe(3);
  });
  it('never gives more than the daily maximum', () => {
    expect(dayChests(5, 1)).toBe(3);
    expect(dayChests(2, 7)).toBe(3);
    expect(dayChests(2, 30)).toBe(3);
  });
});

describe('todayChests', () => {
  const two = [exercise('a'), exercise('b'), exercise('p', { active: false })];
  it('counts what every active exercise would give', () => {
    expect(todayChests(stateWith({ exercises: two }), TODAY)).toEqual({ earned: 0, max: 2 });
  });
  it('includes the streak bonus', () => {
    expect(todayChests(stateWith({ exercises: two, days: sixDays }), TODAY)).toEqual({ earned: 0, max: 3 });
    expect(todayChests(stateWith({ exercises: [exercise('a')], days: sixDays }), TODAY)).toEqual({ earned: 0, max: 2 });
  });
  it('reads what today already earned', () => {
    expect(todayChests(stateWith({ exercises: two, days: { [TODAY]: rec(1, ['a']) } }), TODAY)).toEqual({ earned: 1, max: 2 });
  });
  it('still counts an exercise validated today and paused since', () => {
    const days = { [TODAY]: rec(2, ['a', 'p']) };
    expect(todayChests(stateWith({ exercises: two, days }), TODAY)).toEqual({ earned: 2, max: 3 });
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
