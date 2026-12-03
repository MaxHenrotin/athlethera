import { describe, expect, it } from 'vitest';
import { stateWith } from '../test/fixtures';
import { firstOpenToday, markAction, recordOpen } from './opens';

describe('firstOpenToday', () => {
  const at = (iso: string) => new Date(iso).getTime();
  it('is true when the latest open is the first of the day', () => {
    const s = recordOpen(recordOpen(stateWith(), at('2026-12-02T20:00')), at('2026-12-03T08:00'));
    expect(firstOpenToday(s, '2026-12-03')).toBe(true);
  });
  it('counts opens recorded moments apart as one', () => {
    const s = recordOpen(recordOpen(stateWith(), at('2026-12-03T08:00:00')), at('2026-12-03T08:00:01'));
    expect(firstOpenToday(s, '2026-12-03')).toBe(true);
  });
  it('is false after another open the same day, and before any open', () => {
    const s = recordOpen(recordOpen(stateWith(), at('2026-12-03T08:00')), at('2026-12-03T12:00'));
    expect(firstOpenToday(s, '2026-12-03')).toBe(false);
    expect(firstOpenToday(stateWith(), '2026-12-03')).toBe(false);
  });
});

describe('recordOpen', () => {
  it('records each time the player opens the app, with nothing done yet', () => {
    const once = recordOpen(stateWith(), 1000);
    expect(recordOpen(once, 5000).opens).toEqual([{ at: 1000, acted: false }, { at: 5000, acted: false }]);
  });
});

describe('markAction', () => {
  it('marks the latest open as one that led to an exercise done', () => {
    const s = recordOpen(recordOpen(stateWith(), 1000), 5000);
    expect(markAction(s).opens).toEqual([{ at: 1000, acted: false }, { at: 5000, acted: true }]);
  });
  it('changes nothing before any open, or when the open already counts', () => {
    const none = stateWith();
    expect(markAction(none)).toBe(none);
    const acted = markAction(recordOpen(none, 1000));
    expect(markAction(acted)).toBe(acted);
  });
});
