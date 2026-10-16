import { describe, expect, it } from 'vitest';
import { stateWith } from '../test/fixtures';
import { FUTURE_DAYS, pathNodes } from './path';
import type { DayRecord } from './state';

const rec = (chests = 1): DayRecord => ({ finishedAt: 0, chests, done: ['a'], skipped: [] });
const TODAY = '2026-10-16';

describe('pathNodes', () => {
  it('starts on the first day, ends a week ahead', () => {
    const nodes = pathNodes(stateWith({ firstDay: '2026-10-14' }), TODAY);
    expect(nodes.map((n) => n.day)).toEqual([
      '2026-10-14', '2026-10-15', '2026-10-16', '2026-10-17', '2026-10-18', '2026-10-19',
      '2026-10-20', '2026-10-21', '2026-10-22', '2026-10-23',
    ]);
    expect(nodes.length).toBe(3 + FUTURE_DAYS);
  });
  it('starts today on a fresh save', () => {
    expect(pathNodes(stateWith({ firstDay: null }), TODAY)[0]).toMatchObject({ day: TODAY, status: 'today', isToday: true });
  });
  it('marks past days done or missed, and the days to come locked', () => {
    const nodes = pathNodes(stateWith({ firstDay: '2026-10-14', days: { '2026-10-14': rec(2) } }), TODAY);
    expect(nodes.slice(0, 4)).toEqual([
      { day: '2026-10-14', status: 'done', isToday: false, chests: 2 },
      { day: '2026-10-15', status: 'missed', isToday: false, chests: 0 },
      { day: TODAY, status: 'today', isToday: true, chests: 1 },
      { day: '2026-10-17', status: 'locked', isToday: false, chests: 1 },
    ]);
  });
  it('shows today done once its session is finished', () => {
    const nodes = pathNodes(stateWith({ firstDay: TODAY, days: { [TODAY]: rec() } }), TODAY);
    expect(nodes[0]).toEqual({ day: TODAY, status: 'done', isToday: true, chests: 1 });
  });
  it('announces the bonus chests the streak will reach', () => {
    // 5 days done up to yesterday: today is day 6, tomorrow day 7 (2 chests).
    const days = Object.fromEntries(['11', '12', '13', '14', '15'].map((d) => [`2026-10-${d}`, rec()]));
    const nodes = pathNodes(stateWith({ firstDay: '2026-10-11', days }), TODAY);
    const ahead = nodes.filter((n) => n.day >= TODAY).map((n) => n.chests);
    expect(ahead).toEqual([1, 2, 1, 1, 1, 1, 1, 1]);
  });
});
