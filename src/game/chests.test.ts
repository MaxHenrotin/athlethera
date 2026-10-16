import { describe, expect, it } from 'vitest';
import { chestsForStreak, collectUrl, MAX_CHESTS_PER_DAY } from './chests';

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
